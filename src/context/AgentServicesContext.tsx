import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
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
import {
  boostPackageById,
  paymentMethodLabel,
  planById,
  VERIFICATION_DOCS,
} from '../lib/agentServices';
import { addDays, toDateKey } from '../lib/schedule';

interface AgentServicesContextValue {
  verification: AgentVerification;
  missingDocCount: number;
  toggleDocument: (id: AgentVerificationDocId) => void;
  submitVerification: () => void;
  simulateVerificationReview: (approved: boolean) => void;
  planId: BillingPlanId;
  cycle: BillingCycle;
  renewalDate: string;
  invoices: BillingInvoice[];
  paymentMethod: SavedPaymentMethod;
  changePlan: (planId: BillingPlanId, cycle?: BillingCycle) => void;
  changeCycle: (cycle: BillingCycle) => void;
  payInvoice: (invoiceId: string) => void;
  updatePaymentMethod: (kind: PaymentMethodKind, reference: string) => void;
  boosts: ListingBoost[];
  activeBoostCount: number;
  startBoost: (listingId: string, packageId: BoostPackageId) => ListingBoost | null;
  endBoost: (boostId: string) => void;
  isListingBoosted: (listingId: string) => boolean;
}

const AgentServicesContext = createContext<AgentServicesContextValue | null>(null);

function createSeedInvoices(): BillingInvoice[] {
  const now = new Date();
  const invoiceNumber = (dateKey: string) =>
    `INV-${dateKey.replace(/-/g, '').slice(0, 8)}-01`;
  const dueDate = toDateKey(addDays(now, -6));
  const lastMonth = toDateKey(addDays(now, -30));
  const twoMonthsAgo = toDateKey(addDays(now, -60));

  return [
    {
      id: invoiceNumber(dueDate),
      issuedAt: dueDate,
      description: 'Pro plan · Monthly',
      amount: 1499,
      status: 'due',
    },
    {
      id: invoiceNumber(lastMonth),
      issuedAt: lastMonth,
      description: 'Pro plan · Monthly',
      amount: 1499,
      status: 'paid',
    },
    {
      id: invoiceNumber(twoMonthsAgo),
      issuedAt: twoMonthsAgo,
      description: 'Pro plan · Monthly',
      amount: 1499,
      status: 'paid',
    },
  ];
}

function createSeedBoosts(): ListingBoost[] {
  const now = new Date();
  return [
    {
      id: 'BST-2001',
      listingId: 'AGL-KSNOAC',
      packageId: 'featured',
      startedAt: toDateKey(addDays(now, -2)),
      expiresAt: toDateKey(addDays(now, 5)),
      status: 'active',
      impressions: 1284,
      clicks: 63,
    },
    {
      id: 'BST-2002',
      listingId: 'AGL-KSN01',
      packageId: 'spotlight',
      startedAt: toDateKey(addDays(now, -14)),
      expiresAt: toDateKey(addDays(now, -11)),
      status: 'ended',
      impressions: 642,
      clicks: 21,
    },
  ];
}

export function AgentServicesProvider({ children }: { children: ReactNode }) {
  const [verification, setVerification] = useState<AgentVerification>(() => ({
    status: 'action_required',
    documents: { identity: false, license: false, authority: false },
  }));
  const [planId, setPlanId] = useState<BillingPlanId>('pro');
  const [cycle, setCycle] = useState<BillingCycle>('monthly');
  const [invoices, setInvoices] = useState<BillingInvoice[]>(createSeedInvoices);
  const [paymentMethod, setPaymentMethod] = useState<SavedPaymentMethod>({
    id: 'pm-gcash-demo',
    kind: 'gcash',
    label: 'GCash',
    detail: '•••• 0142',
  });
  const [boosts, setBoosts] = useState<ListingBoost[]>(createSeedBoosts);
  const boostSequence = useRef(2002);

  const missingDocCount = useMemo(
    () => VERIFICATION_DOCS.filter((doc) => !verification.documents[doc.id]).length,
    [verification.documents],
  );

  const toggleDocument = useCallback((id: AgentVerificationDocId) => {
    setVerification((current) => {
      if (current.status !== 'action_required') return current;
      return {
        ...current,
        documents: { ...current.documents, [id]: !current.documents[id] },
      };
    });
  }, []);

  const submitVerification = useCallback(() => {
    setVerification((current) => {
      const allAttached = VERIFICATION_DOCS.every((doc) => current.documents[doc.id]);
      if (current.status !== 'action_required' || !allAttached) return current;
      return {
        ...current,
        status: 'in_review',
        submittedAt: new Date().toISOString(),
        reviewedAt: undefined,
      };
    });
  }, []);

  const simulateVerificationReview = useCallback((approved: boolean) => {
    setVerification((current) => {
      if (current.status !== 'in_review') return current;
      if (approved) {
        return {
          ...current,
          status: 'verified',
          reviewedAt: new Date().toISOString(),
        };
      }
      return {
        ...current,
        status: 'action_required',
        submittedAt: undefined,
        reviewedAt: undefined,
        documents: { ...current.documents, license: false, authority: false },
      };
    });
  }, []);

  const renewalDate = useMemo(() => toDateKey(addDays(new Date(), 15)), []);

  const changePlan = useCallback(
    (nextPlanId: BillingPlanId, nextCycle?: BillingCycle) => {
      setPlanId(nextPlanId);
      if (nextCycle) setCycle(nextCycle);
    },
    [],
  );

  const changeCycle = useCallback((nextCycle: BillingCycle) => {
    setCycle(nextCycle);
  }, []);

  const payInvoice = useCallback((invoiceId: string) => {
    setInvoices((current) =>
      current.map((invoice) =>
        invoice.id === invoiceId ? { ...invoice, status: 'paid' } : invoice,
      ),
    );
  }, []);

  const updatePaymentMethod = useCallback((kind: PaymentMethodKind, reference: string) => {
    const lastFour = reference.replace(/\s/g, '').slice(-4);
    setPaymentMethod({
      id: `pm-${kind}-${lastFour}`,
      kind,
      label: paymentMethodLabel(kind),
      detail: `•••• ${lastFour}`,
    });
  }, []);

  const startBoost = useCallback(
    (listingId: string, packageId: BoostPackageId) => {
      if (boosts.some((item) => item.listingId === listingId && item.status === 'active')) {
        return null;
      }
      boostSequence.current += 1;
      const pkg = boostPackageById(packageId);
      const now = new Date();
      const boost: ListingBoost = {
        id: `BST-${boostSequence.current}`,
        listingId,
        packageId,
        startedAt: toDateKey(now),
        expiresAt: toDateKey(addDays(now, pkg.days)),
        status: 'active',
        impressions: 0,
        clicks: 0,
      };
      setBoosts((current) => [boost, ...current]);
      return boost;
    },
    [boosts],
  );

  const endBoost = useCallback((boostId: string) => {
    setBoosts((current) =>
      current.map((boost) =>
        boost.id === boostId ? { ...boost, status: 'ended' } : boost,
      ),
    );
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
      toggleDocument,
      submitVerification,
      simulateVerificationReview,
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
      toggleDocument,
      submitVerification,
      simulateVerificationReview,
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
