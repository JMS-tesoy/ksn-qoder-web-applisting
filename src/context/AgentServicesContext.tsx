import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { supabase } from '../lib/supabase';
import {
  errorMessage,
  toAgentVerification,
  toBillingInvoice,
  toBoostRequest,
  toListingBoost,
  toPaymentMethod,
  type AgentBillingInvoiceRow,
  type AgentBillingRow,
  type AgentBoostRequestRow,
  type AgentBoostRow,
  type AgentVerificationDocRow,
  type AgentVerificationRow,
} from '../lib/db';
import { hasActiveAgentAccess } from '../lib/account';
import type {
  AgentVerification,
  AgentVerificationDocId,
  BillingCycle,
  BillingInvoice,
  BillingPlanId,
  BoostPackageId,
  BoostRequest,
  ListingBoost,
  PaymentMethodKind,
  SavedPaymentMethod,
} from '../types';
import { VERIFICATION_DOCS } from '../lib/agentServices';
import {
  removeVerificationDocument,
  removeVerificationObject,
  uploadVerificationDocument,
} from '../lib/verificationDocs';
import { addDays, toDateKey } from '../lib/schedule';
import { useAuth } from './AuthContext';

interface AgentServicesContextValue {
  verification: AgentVerification;
  missingDocCount: number;
  loading: boolean;
  refresh: () => Promise<void>;
  uploadDocument: (id: AgentVerificationDocId, file: File) => Promise<AgentVerification>;
  removeDocument: (id: AgentVerificationDocId) => Promise<AgentVerification>;
  submitVerification: () => Promise<AgentVerification>;
  planId: BillingPlanId;
  cycle: BillingCycle;
  renewalDate: string;
  invoices: BillingInvoice[];
  paymentMethod: SavedPaymentMethod | null;
  changePlan: (planId: BillingPlanId, cycle?: BillingCycle) => Promise<void>;
  changeCycle: (cycle: BillingCycle) => Promise<void>;
  submitInvoicePayment: (invoiceId: string, reference: string) => Promise<BillingInvoice>;
  updatePaymentMethod: (
    kind: PaymentMethodKind,
    reference: string,
  ) => Promise<SavedPaymentMethod | null>;
  boosts: ListingBoost[];
  boostRequests: BoostRequest[];
  activeBoostCount: number;
  requestBoost: (listingId: string, packageId: BoostPackageId) => Promise<BoostRequest>;
  submitBoostPayment: (requestId: string, reference: string) => Promise<BoostRequest>;
  cancelBoostRequest: (requestId: string) => Promise<BoostRequest>;
  endBoost: (boostId: string) => Promise<ListingBoost>;
  isListingBoosted: (listingId: string) => boolean;
}

const AgentServicesContext = createContext<AgentServicesContextValue | null>(null);

export function agentServicesErrorMessage(error: unknown) {
  const message = errorMessage(error, '');
  if (/UNAUTHENTICATED/.test(message)) return 'Please sign in to manage agent services.';
  if (/AGENT_ACCESS_REQUIRED/.test(message)) {
    return 'Only active KSN advisors have a services workspace.';
  }
  if (/ADMIN_REQUIRED/.test(message)) return 'Only KSN admins can review this.';
  if (/VERIFICATION_INCOMPLETE/.test(message)) {
    return 'Upload all three documents before submitting for review.';
  }
  if (/VERIFICATION_LOCKED/.test(message)) {
    return 'Your verification is locked while it is under review.';
  }
  if (/VERIFICATION_PATH_NOT_OWNED|VERIFICATION_OBJECT_NOT_FOUND|VERIFICATION_OBJECT_INVALID/.test(message)) {
    return 'We could not attach that document. Upload it again from your account.';
  }
  if (/INVALID_DOCUMENT/.test(message)) return 'That document type is not recognised.';
  if (/INVALID_NOTE/.test(message)) return 'Keep the review note under 500 characters.';
  if (/INVALID_STATE/.test(message)) return 'This item can no longer be changed in its current state.';
  if (/INVALID_PLAN/.test(message)) return 'Choose a valid plan.';
  if (/INVALID_CYCLE/.test(message)) return 'Choose monthly or annual billing.';
  if (/INVALID_PAYMENT_KIND/.test(message)) return 'Choose a payment method.';
  if (/INVALID_REFERENCE/.test(message)) {
    return 'Enter a payment reference between 4 and 64 characters.';
  }
  if (/INVALID_RESPONSE/.test(message)) return 'Choose whether to approve or reject.';
  if (/INVOICE_NOT_FOUND/.test(message)) return 'We could not find that invoice.';
  if (/INVALID_PACKAGE/.test(message)) return 'Choose a valid boost package.';
  if (/BOOST_ALREADY_ACTIVE/.test(message)) return 'This listing already has an active boost.';
  if (/BOOST_REQUEST_OPEN/.test(message)) {
    return 'This listing already has a payment request awaiting confirmation. Complete or cancel it first.';
  }
  if (/BOOST_NOT_FOUND/.test(message)) return 'We could not find that boost request.';
  if (/LISTING_NOT_FOUND/.test(message)) return 'Choose one of your live listings to boost.';
  return message || 'Something went wrong with agent services. Please try again.';
}

function defaultRenewalDate() {
  return toDateKey(addDays(new Date(), 15));
}

function defaultVerification(): AgentVerification {
  return {
    status: 'action_required',
    documents: { identity: false, license: false, authority: false },
    files: {},
  };
}

function defaultPaymentMethod(): SavedPaymentMethod | null {
  return null;
}

export function AgentServicesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const isAgent = hasActiveAgentAccess(user);
  const userId = user?.id;
  const [verification, setVerification] = useState<AgentVerification>(defaultVerification);
  const [planId, setPlanId] = useState<BillingPlanId>('starter');
  const [cycle, setCycle] = useState<BillingCycle>('monthly');
  const [renewalDate, setRenewalDate] = useState<string>(defaultRenewalDate);
  const [invoices, setInvoices] = useState<BillingInvoice[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<SavedPaymentMethod | null>(null);
  const [boosts, setBoosts] = useState<ListingBoost[]>([]);
  const [boostRequests, setBoostRequests] = useState<BoostRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const loadSeq = useRef(0);

  const resetServices = useCallback(() => {
    setVerification(defaultVerification());
    setPlanId('starter');
    setCycle('monthly');
    setRenewalDate(defaultRenewalDate());
    setInvoices([]);
    setPaymentMethod(defaultPaymentMethod());
    setBoosts([]);
    setBoostRequests([]);
    setLoading(false);
  }, []);

  const loadServices = useCallback(
    async (showLoading = true) => {
      if (!userId || !isAgent) return;
      const seq = ++loadSeq.current;
      if (showLoading) setLoading(true);
      try {
        const ensured = await supabase.rpc('ensure_agent_services');
        if (ensured.error || loadSeq.current !== seq) {
          if (loadSeq.current === seq) setLoading(false);
          return;
        }
        const [verificationRes, verificationDocsRes, billingRes, invoicesRes, boostsRes, requestsRes] =
          await Promise.all([
            supabase.from('agent_verifications').select('*').maybeSingle(),
            supabase.from('agent_verification_docs').select('*'),
            supabase.from('agent_billing').select('*').maybeSingle(),
            supabase
              .from('agent_billing_invoices')
              .select('*')
              .order('issued_at', { ascending: false }),
            supabase.from('agent_boosts').select('*').order('started_at', { ascending: false }),
            supabase
              .from('agent_boost_requests')
              .select('*')
              .order('created_at', { ascending: false }),
          ]);
        if (loadSeq.current !== seq) return;
        if (!verificationRes.error && verificationRes.data) {
          const docRows = verificationDocsRes.error
            ? []
            : ((verificationDocsRes.data ?? []) as AgentVerificationDocRow[]);
          setVerification(
            toAgentVerification(verificationRes.data as AgentVerificationRow, docRows),
          );
        }
        if (!billingRes.error && billingRes.data) {
          const billing = billingRes.data as AgentBillingRow;
          setPlanId(billing.plan_id);
          setCycle(billing.billing_cycle);
          setRenewalDate(billing.renewal_on);
          setPaymentMethod(toPaymentMethod(billing));
        }
        if (!invoicesRes.error) {
          setInvoices(
            ((invoicesRes.data ?? []) as AgentBillingInvoiceRow[]).map(toBillingInvoice),
          );
        }
        if (!boostsRes.error) {
          setBoosts(((boostsRes.data ?? []) as AgentBoostRow[]).map(toListingBoost));
        }
        if (!requestsRes.error) {
          setBoostRequests(
            ((requestsRes.data ?? []) as AgentBoostRequestRow[]).map(toBoostRequest),
          );
        }
        setLoading(false);
      } catch {
        if (loadSeq.current === seq) setLoading(false);
      }
    },
    [userId, isAgent],
  );

  useEffect(() => {
    if (!userId || !isAgent) {
      loadSeq.current += 1;
      resetServices();
      return;
    }
    void loadServices(true);
  }, [userId, isAgent, resetServices, loadServices]);

  useEffect(() => {
    if (!userId || !isAgent) return;
    const onFocus = () => {
      void loadServices(false);
    };
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener('focus', onFocus);
    };
  }, [userId, isAgent, loadServices]);

  const refresh = useCallback(async () => {
    await loadServices(false);
  }, [loadServices]);

  const missingDocCount = useMemo(
    () => VERIFICATION_DOCS.filter((doc) => !verification.files[doc.id]).length,
    [verification.files],
  );

  const uploadDocument = useCallback(
    async (id: AgentVerificationDocId, file: File) => {
      if (!userId) throw new Error(agentServicesErrorMessage('UNAUTHENTICATED'));
      try {
        const { row, storagePath, name } = await uploadVerificationDocument(userId, id, file);
        const previousPath = verification.files[id]?.path;
        const files: AgentVerification['files'] = {
          ...verification.files,
          [id]: {
            name: name || 'Uploaded document',
            path: storagePath,
            uploadedAt: new Date().toISOString(),
          },
        };
        const next: AgentVerification = { ...toAgentVerification(row), files };
        setVerification(next);
        if (previousPath && previousPath !== storagePath) {
          await removeVerificationObject(userId, previousPath);
        }
        return next;
      } catch (error) {
        throw new Error(agentServicesErrorMessage(error));
      }
    },
    [userId, verification.files],
  );

  const removeDocument = useCallback(
    async (id: AgentVerificationDocId) => {
      if (!userId) throw new Error(agentServicesErrorMessage('UNAUTHENTICATED'));
      try {
        const previousPath = verification.files[id]?.path;
        const row = await removeVerificationDocument(id);
        const files: AgentVerification['files'] = { ...verification.files };
        delete files[id];
        const next: AgentVerification = { ...toAgentVerification(row), files };
        setVerification(next);
        await removeVerificationObject(userId, previousPath);
        return next;
      } catch (error) {
        throw new Error(agentServicesErrorMessage(error));
      }
    },
    [userId, verification.files],
  );

  const submitVerification = useCallback(async () => {
    const { data, error } = await supabase.rpc('submit_verification');
    if (error) throw new Error(agentServicesErrorMessage(error));
    const next = toAgentVerification(data as AgentVerificationRow, []);
    setVerification((current) => ({ ...next, files: current.files }));
    return next;
  }, []);

  const changePlan = useCallback(async (nextPlanId: BillingPlanId, nextCycle?: BillingCycle) => {
    const { data, error } = await supabase.rpc('change_billing_plan', {
      p_plan: nextPlanId,
      p_cycle: nextCycle ?? null,
    });
    if (error) throw new Error(agentServicesErrorMessage(error));
    const row = data as AgentBillingRow;
    setPlanId(row.plan_id);
    setCycle(row.billing_cycle);
    setRenewalDate(row.renewal_on);
    setPaymentMethod(toPaymentMethod(row));
  }, []);

  const changeCycle = useCallback(
    async (nextCycle: BillingCycle) => {
      await changePlan(planId, nextCycle);
    },
    [changePlan, planId],
  );

  const submitInvoicePayment = useCallback(async (invoiceId: string, reference: string) => {
    const { data, error } = await supabase.rpc('submit_invoice_payment', {
      p_invoice_id: invoiceId,
      p_reference: reference,
    });
    if (error) throw new Error(agentServicesErrorMessage(error));
    const invoice = toBillingInvoice(data as AgentBillingInvoiceRow);
    setInvoices((current) =>
      current.map((item) => (item.id === invoice.id ? invoice : item)),
    );
    return invoice;
  }, []);

  const updatePaymentMethod = useCallback(
    async (kind: PaymentMethodKind, reference: string) => {
      const { data, error } = await supabase.rpc('update_payment_method', {
        p_kind: kind,
        p_reference: reference,
      });
      if (error) throw new Error(agentServicesErrorMessage(error));
      const row = data as AgentBillingRow;
      const next = toPaymentMethod(row);
      setPlanId(row.plan_id);
      setCycle(row.billing_cycle);
      setRenewalDate(row.renewal_on);
      setPaymentMethod(next);
      return next;
    },
    [],
  );

  const requestBoost = useCallback(async (listingId: string, packageId: BoostPackageId) => {
    const { data, error } = await supabase.rpc('request_boost', {
      p_listing_id: listingId,
      p_package: packageId,
    });
    if (error) throw new Error(agentServicesErrorMessage(error));
    const request = toBoostRequest(data as AgentBoostRequestRow);
    setBoostRequests((current) => [
      request,
      ...current.filter((item) => item.id !== request.id),
    ]);
    return request;
  }, []);

  const submitBoostPayment = useCallback(async (requestId: string, reference: string) => {
    const { data, error } = await supabase.rpc('submit_boost_payment', {
      p_request_id: requestId,
      p_reference: reference,
    });
    if (error) throw new Error(agentServicesErrorMessage(error));
    const request = toBoostRequest(data as AgentBoostRequestRow);
    setBoostRequests((current) =>
      current.map((item) => (item.id === request.id ? request : item)),
    );
    return request;
  }, []);

  const cancelBoostRequest = useCallback(async (requestId: string) => {
    const { data, error } = await supabase.rpc('cancel_boost_request', {
      p_request_id: requestId,
    });
    if (error) throw new Error(agentServicesErrorMessage(error));
    const request = toBoostRequest(data as AgentBoostRequestRow);
    setBoostRequests((current) =>
      current.map((item) => (item.id === request.id ? request : item)),
    );
    return request;
  }, []);

  const endBoost = useCallback(async (boostId: string) => {
    const { data, error } = await supabase.rpc('end_boost', { p_boost_id: boostId });
    if (error) throw new Error(agentServicesErrorMessage(error));
    const boost = toListingBoost(data as AgentBoostRow);
    setBoosts((current) =>
      current.map((item) => (item.id === boost.id ? boost : item)),
    );
    return boost;
  }, []);

  const boostedListingIds = useMemo(
    () =>
      new Set(
        boosts
          .filter((boost) => boost.status === 'active')
          .map((boost) => boost.listingId),
      ),
    [boosts],
  );

  const isListingBoosted = useCallback(
    (listingId: string) => boostedListingIds.has(listingId),
    [boostedListingIds],
  );

  const activeBoostCount = boostedListingIds.size;

  const value = useMemo(
    () => ({
      verification,
      missingDocCount,
      loading,
      refresh,
      uploadDocument,
      removeDocument,
      submitVerification,
      planId,
      cycle,
      renewalDate,
      invoices,
      paymentMethod,
      changePlan,
      changeCycle,
      submitInvoicePayment,
      updatePaymentMethod,
      boosts,
      boostRequests,
      activeBoostCount,
      requestBoost,
      submitBoostPayment,
      cancelBoostRequest,
      endBoost,
      isListingBoosted,
    }),
    [
      verification,
      missingDocCount,
      loading,
      refresh,
      uploadDocument,
      removeDocument,
      submitVerification,
      planId,
      cycle,
      renewalDate,
      invoices,
      paymentMethod,
      changePlan,
      changeCycle,
      submitInvoicePayment,
      updatePaymentMethod,
      boosts,
      boostRequests,
      activeBoostCount,
      requestBoost,
      submitBoostPayment,
      cancelBoostRequest,
      endBoost,
      isListingBoosted,
    ],
  );

  return (
    <AgentServicesContext.Provider value={value}>{children}</AgentServicesContext.Provider>
  );
}

export function useAgentServices() {
  const context = useContext(AgentServicesContext);
  if (!context) {
    throw new Error('useAgentServices must be used within AgentServicesProvider');
  }
  return context;
}
