import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { supabase } from '../lib/supabase';
import {
  errorMessage,
  toAgentVerification,
  toBillingInvoice,
  toListingBoost,
  toPaymentMethod,
  type AgentBillingInvoiceRow,
  type AgentBillingRow,
  type AgentBoostRow,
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
  ListingBoost,
  PaymentMethodKind,
  SavedPaymentMethod,
} from '../types';
import { VERIFICATION_DOCS } from '../lib/agentServices';
import { addDays, toDateKey } from '../lib/schedule';
import { useAuth } from './AuthContext';

interface AgentServicesContextValue {
  verification: AgentVerification;
  missingDocCount: number;
  loading: boolean;
  toggleDocument: (id: AgentVerificationDocId) => Promise<AgentVerification>;
  submitVerification: () => Promise<AgentVerification>;
  planId: BillingPlanId;
  cycle: BillingCycle;
  renewalDate: string;
  invoices: BillingInvoice[];
  paymentMethod: SavedPaymentMethod;
  changePlan: (planId: BillingPlanId, cycle?: BillingCycle) => Promise<void>;
  changeCycle: (cycle: BillingCycle) => Promise<void>;
  payInvoice: (invoiceId: string) => Promise<BillingInvoice>;
  updatePaymentMethod: (kind: PaymentMethodKind, reference: string) => Promise<SavedPaymentMethod>;
  boosts: ListingBoost[];
  activeBoostCount: number;
  startBoost: (listingId: string, packageId: BoostPackageId) => Promise<ListingBoost>;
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
  if (/ADMIN_REQUIRED/.test(message)) return 'Only KSN admins can review verification.';
  if (/VERIFICATION_LOCKED/.test(message)) {
    return 'Your verification is locked while it is under review.';
  }
  if (/VERIFICATION_INCOMPLETE/.test(message)) {
    return 'Mark all three documents as attached before submitting.';
  }
  if (/INVALID_DOCUMENT/.test(message)) return 'That document type is not recognised.';
  if (/INVALID_STATE/.test(message)) return 'This item can no longer be changed in its current state.';
  if (/INVALID_PLAN/.test(message)) return 'Choose a valid plan.';
  if (/INVALID_CYCLE/.test(message)) return 'Choose monthly or annual billing.';
  if (/INVALID_PAYMENT_KIND/.test(message)) return 'Choose a payment method.';
  if (/INVALID_REFERENCE/.test(message)) {
    return 'Enter a payment reference between 4 and 64 characters.';
  }
  if (/INVOICE_NOT_FOUND/.test(message)) return 'We could not find that invoice.';
  if (/INVALID_PACKAGE/.test(message)) return 'Choose a valid boost package.';
  if (/BOOST_ALREADY_ACTIVE/.test(message)) return 'This listing already has an active boost.';
  if (/BOOST_NOT_FOUND/.test(message)) return 'We could not find that boost.';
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
  };
}

function defaultPaymentMethod(): SavedPaymentMethod {
  return { id: 'pm-gcash-0142', kind: 'gcash', label: 'GCash', detail: '•••• 0142' };
}

export function AgentServicesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const isAgent = hasActiveAgentAccess(user);
  const userId = user?.id;
  const [verification, setVerification] = useState<AgentVerification>(defaultVerification);
  const [planId, setPlanId] = useState<BillingPlanId>('pro');
  const [cycle, setCycle] = useState<BillingCycle>('monthly');
  const [renewalDate, setRenewalDate] = useState<string>(defaultRenewalDate);
  const [invoices, setInvoices] = useState<BillingInvoice[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<SavedPaymentMethod>(defaultPaymentMethod);
  const [boosts, setBoosts] = useState<ListingBoost[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!userId || !isAgent) {
      setVerification(defaultVerification());
      setPlanId('pro');
      setCycle('monthly');
      setRenewalDate(defaultRenewalDate());
      setInvoices([]);
      setPaymentMethod(defaultPaymentMethod());
      setBoosts([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    (async () => {
      const ensured = await supabase.rpc('ensure_agent_services');
      if (ensured.error && !cancelled) {
        setLoading(false);
        return;
      }
      const [verificationRes, billingRes, invoicesRes, boostsRes] = await Promise.all([
        supabase.from('agent_verifications').select('*').maybeSingle(),
        supabase.from('agent_billing').select('*').maybeSingle(),
        supabase
          .from('agent_billing_invoices')
          .select('*')
          .order('issued_at', { ascending: false }),
        supabase.from('agent_boosts').select('*').order('started_at', { ascending: false }),
      ]);
      if (cancelled) return;
      if (!verificationRes.error && verificationRes.data) {
        setVerification(toAgentVerification(verificationRes.data as AgentVerificationRow));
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
        setBoosts(
          ((boostsRes.data ?? []) as AgentBoostRow[]).map(toListingBoost),
        );
      }
      setLoading(false);
    })().catch(() => {
      if (!cancelled) setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [userId, isAgent]);

  const missingDocCount = useMemo(
    () => VERIFICATION_DOCS.filter((doc) => !verification.documents[doc.id]).length,
    [verification.documents],
  );

  const toggleDocument = useCallback(async (id: AgentVerificationDocId) => {
    const { data, error } = await supabase.rpc('toggle_verification_doc', { p_doc: id });
    if (error) throw new Error(agentServicesErrorMessage(error));
    const next = toAgentVerification(data as AgentVerificationRow);
    setVerification(next);
    return next;
  }, []);

  const submitVerification = useCallback(async () => {
    const { data, error } = await supabase.rpc('submit_verification');
    if (error) throw new Error(agentServicesErrorMessage(error));
    const next = toAgentVerification(data as AgentVerificationRow);
    setVerification(next);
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

  const payInvoice = useCallback(async (invoiceId: string) => {
    const { data, error } = await supabase.rpc('pay_invoice', { p_invoice_id: invoiceId });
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

  const startBoost = useCallback(async (listingId: string, packageId: BoostPackageId) => {
    const { data, error } = await supabase.rpc('start_boost', {
      p_listing_id: listingId,
      p_package: packageId,
    });
    if (error) throw new Error(agentServicesErrorMessage(error));
    const boost = toListingBoost(data as AgentBoostRow);
    setBoosts((current) => [boost, ...current.filter((item) => item.id !== boost.id)]);
    return boost;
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
      toggleDocument,
      submitVerification,
      planId,
      cycle,
      renewalDate,
      invoices,
      paymentMethod,
      changePlan,
      changeCycle,
      payInvoice,
      updatePaymentMethod,
      boosts,
      activeBoostCount,
      startBoost,
      endBoost,
      isListingBoosted,
    }),
    [
      verification,
      missingDocCount,
      loading,
      toggleDocument,
      submitVerification,
      planId,
      cycle,
      renewalDate,
      invoices,
      paymentMethod,
      changePlan,
      changeCycle,
      payInvoice,
      updatePaymentMethod,
      boosts,
      activeBoostCount,
      startBoost,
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
