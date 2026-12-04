import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { useEffect, useMemo, useState } from 'react';
import { AccountHubView } from './components/AccountHubView';
import { BlogView } from './components/BlogView';
import { CampaignsView } from './components/CampaignsView';
import { Footer } from './components/Footer';
import { Header, type AppView } from './components/Header';
import { LandingView } from './components/LandingView';
import { MarketplaceView } from './components/MarketplaceView';
import { PropertyDetailDrawer } from './components/PropertyDetailDrawer';
import {
  INITIAL_CAMPAIGNS,
  MARKETPLACE_PROPERTIES,
} from './data/marketplaceData';
import { useLanguage } from './i18n/LanguageContext';
import {
  buildRouteUrl,
  getSeoConfigForRoute,
  parseLocationToRoute,
} from './utils/routes';
import { applySeoMetadata } from './utils/seo';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  auth,
  googleProvider,
} from './firebase/config';
import {
  createFirestoreCampaign,
  createFirestoreOffer,
  getUserAccount,
  subscribeAdminAllProfiles,
  subscribeAdminLeads,
  subscribeMyProfiles,
  subscribePublicCampaigns,
  subscribePublicProfiles,
  subscribeReceivedOffers,
  subscribeSentOffers,
  updateUserShortlist,
} from './firebase/firestoreService';
import type {
  CampaignApplicant,
  CampaignBrief,
  ConsultationLead,
  DirectOffer,
  SponsorshipProperty,
  SportCategory,
  UserAccount,
} from './types/sponsorship';

function pushBrowserUrl(nextUrl: string, replace = false) {
  if (typeof window === 'undefined') return;
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (current === nextUrl) return;
  try {
    if (replace) {
      window.history.replaceState(null, '', nextUrl);
    } else {
      window.history.pushState(null, '', nextUrl);
    }
  } catch {
    // ignore history errors in sandboxed iframes
  }
}

export default function App() {
  const { lang } = useLanguage();
  const initialRoute = useMemo(
    () =>
      typeof window !== 'undefined'
        ? parseLocationToRoute(
            window.location.pathname,
            window.location.search,
            window.location.hash
          )
        : {
            view: 'landing' as AppView,
            sport: 'Tümü' as SportCategory,
            blogSlug: null,
            propertyId: null,
            sectionId: null,
          },
    []
  );

  const [activeView, setActiveView] = useState<AppView>(initialRoute.view);
  const [selectedBlogSlug, setSelectedBlogSlug] = useState<string | null>(
    initialRoute.blogSlug
  );
  const [marketplaceInitialSport, setMarketplaceInitialSport] =
    useState<SportCategory>(initialRoute.sport);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(
    initialRoute.sectionId
  );
  const [pendingPropertyId, setPendingPropertyId] = useState<string | null>(
    initialRoute.propertyId
  );
  const [openCreatorOnMount, setOpenCreatorOnMount] = useState(false);

  const [selectedProperty, setSelectedProperty] =
    useState<SponsorshipProperty | null>(null);

  // Firebase Auth & Account state
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [userAccount, setUserAccount] = useState<UserAccount | null>(null);

  // Live Firestore collections
  const [firestoreProfiles, setFirestoreProfiles] = useState<SponsorshipProperty[]>([]);
  const [myProfiles, setMyProfiles] = useState<SponsorshipProperty[]>([]);
  const [adminProfiles, setAdminProfiles] = useState<SponsorshipProperty[]>([]);
  const [adminLeads, setAdminLeads] = useState<ConsultationLead[]>([]);
  const [firestoreCampaigns, setFirestoreCampaigns] = useState<CampaignBrief[]>([]);
  const [showcaseCampaigns, setShowcaseCampaigns] =
    useState<CampaignBrief[]>(INITIAL_CAMPAIGNS);
  const [sentOffers, setSentOffers] = useState<DirectOffer[]>([]);
  const [receivedOffers, setReceivedOffers] = useState<DirectOffer[]>([]);

  const [guestShortlist, setGuestShortlist] = useState<string[]>([
    'prop-euroleague-guard',
    'prop-wta-singles',
  ]);

  const normalizedUserEmail = (
    firebaseUser?.email ||
    firebaseUser?.providerData?.[0]?.email ||
    ''
  )
    .trim()
    .toLowerCase();

  const isAdmin = Boolean(
    firebaseUser?.emailVerified &&
      normalizedUserEmail === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
  );

  const shortlistIds = userAccount ? userAccount.shortlistIds : guestShortlist;

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const acct = await getUserAccount(user.uid);
          setUserAccount(acct);
          if (!acct || !acct.onboardingCompleted) {
            setActiveView('account');
          }
        } catch {
          setUserAccount(null);
        }
      } else {
        setUserAccount(null);
        setMyProfiles([]);
        setAdminProfiles([]);
        setAdminLeads([]);
        setSentOffers([]);
        setReceivedOffers([]);
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  // Public Marketplace & Open Campaigns live listeners
  useEffect(() => {
    const unsubProfiles = subscribePublicProfiles((items) => {
      setFirestoreProfiles(items);
    });
    const unsubCampaigns = subscribePublicCampaigns((items) => {
      setFirestoreCampaigns(items);
    });
    return () => {
      unsubProfiles();
      unsubCampaigns();
    };
  }, []);

  // Authenticated private/role-scoped listeners
  useEffect(() => {
    if (!firebaseUser) return;
    const unsubMyProfiles = subscribeMyProfiles(firebaseUser.uid, setMyProfiles);
    const unsubSent = subscribeSentOffers(firebaseUser.uid, setSentOffers);
    const unsubReceived = subscribeReceivedOffers(firebaseUser.uid, setReceivedOffers);
    const unsubAdmin = isAdmin ? subscribeAdminAllProfiles(setAdminProfiles) : undefined;
    const unsubAdminLeads = isAdmin ? subscribeAdminLeads(setAdminLeads) : undefined;

    return () => {
      unsubMyProfiles();
      unsubSent();
      unsubReceived();
      if (unsubAdmin) unsubAdmin();
      if (unsubAdminLeads) unsubAdminLeads();
    };
  }, [firebaseUser, isAdmin]);

  const allMarketplaceProperties = useMemo(() => {
    const seen = new Set<string>();
    const combined: SponsorshipProperty[] = [];
    for (const p of [...firestoreProfiles, ...MARKETPLACE_PROPERTIES]) {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        combined.push(p);
      }
    }
    return combined;
  }, [firestoreProfiles]);

  const allCampaigns = useMemo(
    () => [...firestoreCampaigns, ...showcaseCampaigns],
    [firestoreCampaigns, showcaseCampaigns]
  );

  const handleSignInWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveView('landing');
  };

  // Resolve deep-linked ?profil=<id> when properties are loaded
  useEffect(() => {
    if (!pendingPropertyId) return;
    const match = allMarketplaceProperties.find((p) => p.id === pendingPropertyId);
    if (match) {
      setSelectedProperty(match);
      setPendingPropertyId(null);
    }
  }, [pendingPropertyId, allMarketplaceProperties]);

  // Scroll to initial #sectionId if deep-linked on landing page
  useEffect(() => {
    if (activeView === 'landing' && initialRoute.sectionId) {
      const targetId = initialRoute.sectionId;
      window.requestAnimationFrame(() => {
        setTimeout(() => {
          const el = document.getElementById(targetId);
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }, 60);
      });
    }
  }, [initialRoute.sectionId]);

  // Handle browser Back / Forward buttons (popstate)
  useEffect(() => {
    const handlePopState = () => {
      const parsed = parseLocationToRoute(
        window.location.pathname,
        window.location.search,
        window.location.hash
      );
      setOpenCreatorOnMount(false);
      setActiveView(parsed.view);
      setMarketplaceInitialSport(parsed.sport);
      setSelectedBlogSlug(parsed.blogSlug);
      setActiveSectionId(parsed.sectionId);

      if (parsed.propertyId) {
        const found = allMarketplaceProperties.find((p) => p.id === parsed.propertyId);
        if (found) {
          setSelectedProperty(found);
        } else {
          setPendingPropertyId(parsed.propertyId);
        }
      } else {
        setSelectedProperty(null);
        setPendingPropertyId(null);
      }

      if (parsed.view === 'landing' && parsed.sectionId) {
        const targetId = parsed.sectionId;
        window.requestAnimationFrame(() => {
          const el = document.getElementById(targetId);
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        });
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [allMarketplaceProperties]);

  // Synchronize document title, meta description, Open Graph, Twitter Card & JSON-LD for every route
  useEffect(() => {
    const seoConfig = getSeoConfigForRoute({
      view: activeView,
      lang,
      sport: marketplaceInitialSport,
      blogSlug: selectedBlogSlug,
      selectedProperty,
      sectionId: activeSectionId,
    });
    applySeoMetadata(seoConfig);
  }, [
    activeView,
    marketplaceInitialSport,
    selectedBlogSlug,
    selectedProperty,
    activeSectionId,
    lang,
  ]);

  const handleNavigateView = (view: AppView, sectionId?: string) => {
    setOpenCreatorOnMount(false);
    setSelectedBlogSlug(null);
    setSelectedProperty(null);
    setPendingPropertyId(null);
    setActiveSectionId(sectionId ?? null);
    setActiveView(view);

    pushBrowserUrl(
      buildRouteUrl({
        view,
        sport: view === 'marketplace' ? marketplaceInitialSport : 'Tümü',
        sectionId: sectionId ?? null,
      })
    );

    if (sectionId) {
      window.requestAnimationFrame(() => {
        setTimeout(() => {
          const el = document.getElementById(sectionId);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth' });
          }
        }, 40);
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleOpenBlog = (slug?: string) => {
    const nextSlug = slug ?? null;
    setSelectedBlogSlug(nextSlug);
    setSelectedProperty(null);
    setPendingPropertyId(null);
    setActiveSectionId(null);
    setActiveView('blog');
    pushBrowserUrl(buildRouteUrl({ view: 'blog', blogSlug: nextSlug }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenMarketplace = (initialSport: SportCategory = 'Tümü') => {
    setMarketplaceInitialSport(initialSport);
    setSelectedBlogSlug(null);
    setSelectedProperty(null);
    setPendingPropertyId(null);
    setActiveSectionId(null);
    setActiveView('marketplace');
    pushBrowserUrl(buildRouteUrl({ view: 'marketplace', sport: initialSport }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMarketplaceSportChange = (sport: SportCategory) => {
    setMarketplaceInitialSport(sport);
    pushBrowserUrl(
      buildRouteUrl({
        view: 'marketplace',
        sport,
        propertyId: selectedProperty?.id ?? null,
      })
    );
  };

  const handleSelectProperty = (property: SponsorshipProperty) => {
    setSelectedProperty(property);
    pushBrowserUrl(
      buildRouteUrl({
        view: activeView,
        sport: marketplaceInitialSport,
        propertyId: property.id,
      })
    );
  };

  const handleCloseProperty = () => {
    setSelectedProperty(null);
    setPendingPropertyId(null);
    pushBrowserUrl(
      buildRouteUrl({
        view: activeView,
        sport: marketplaceInitialSport,
        blogSlug: selectedBlogSlug,
        sectionId: activeSectionId,
      }),
      true
    );
  };

  const handleOpenNewCampaign = () => {
    if (!firebaseUser) {
      setActiveView('account');
      pushBrowserUrl(buildRouteUrl({ view: 'account' }));
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setOpenCreatorOnMount(true);
    setActiveView('campaigns');
    pushBrowserUrl(buildRouteUrl({ view: 'campaigns' }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleShortlist = (propertyId: string) => {
    const next = shortlistIds.includes(propertyId)
      ? shortlistIds.filter((id) => id !== propertyId)
      : [...shortlistIds, propertyId];

    if (firebaseUser && userAccount) {
      setUserAccount({ ...userAccount, shortlistIds: next });
      void updateUserShortlist(firebaseUser.uid, next);
    } else {
      setGuestShortlist(next);
    }
  };

  const handleSendDirectOffer = async ({
    property,
    deliverableLabel,
    budgetUsd,
    campaignNote,
  }: {
    property: SponsorshipProperty;
    deliverableLabel: string;
    budgetUsd: number;
    campaignNote: string;
  }) => {
    if (!firebaseUser) {
      setActiveView('account');
      return;
    }
    await createFirestoreOffer(
      firebaseUser.uid,
      userAccount?.companyOrOrg || userAccount?.displayName || firebaseUser.displayName || 'Marka Hesabı',
      {
        recipientUid: property.ownerId || 'platform-curated-roster',
        propertyId: property.id,
        propertyName: property.name,
        sport: property.sport,
        deliverableLabel,
        budgetUsd,
        campaignNote,
      }
    );
  };

  const handleCreateCampaign = async (payload: {
    title: string;
    brandName: string;
    objective: string;
    sports: string[];
    channels: string[];
    budgetUsd: number;
    deadline: string;
    deliverableSummary: string;
  }): Promise<string> => {
    if (!firebaseUser) {
      setActiveView('account');
      throw new Error('Oturum gerekli');
    }
    return createFirestoreCampaign(firebaseUser.uid, payload);
  };

  const handleUpdateLocalApplicantStatus = (
    campaignId: string,
    applicantId: string,
    status: CampaignApplicant['status']
  ) => {
    setShowcaseCampaigns((prev) =>
      prev.map((camp) => {
        if (camp.id !== campaignId) return camp;
        return {
          ...camp,
          applicants: camp.applicants.map((app) =>
            app.id === applicantId ? { ...app, status } : app
          ),
        };
      })
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F8F9] text-[#072B33]">
      <Header
        activeView={activeView}
        isSignedIn={Boolean(firebaseUser)}
        onNavigateView={handleNavigateView}
      />

      <div className="flex-1">
        {activeView === 'landing' && (
          <LandingView
            properties={allMarketplaceProperties}
            shortlistIds={shortlistIds}
            onSelectProperty={handleSelectProperty}
            onToggleShortlist={handleToggleShortlist}
            onOpenMarketplace={handleOpenMarketplace}
            onOpenNewCampaign={handleOpenNewCampaign}
            onOpenAccount={() => handleNavigateView('account')}
            onOpenBlog={handleOpenBlog}
          />
        )}

        {activeView === 'blog' && (
          <BlogView
            selectedSlug={selectedBlogSlug}
            onSelectPost={(slug) => handleOpenBlog(slug ?? undefined)}
            onOpenMarketplace={() => handleOpenMarketplace('Tümü')}
            onOpenNewCampaign={handleOpenNewCampaign}
            onBackToLanding={() => handleNavigateView('landing')}
          />
        )}

        {activeView === 'marketplace' && (
          <MarketplaceView
            properties={allMarketplaceProperties}
            initialSport={marketplaceInitialSport}
            shortlistIds={shortlistIds}
            onSportChange={handleMarketplaceSportChange}
            onSelectProperty={handleSelectProperty}
            onToggleShortlist={handleToggleShortlist}
            onBackToLanding={() => handleNavigateView('landing')}
            onOpenNewCampaign={handleOpenNewCampaign}
          />
        )}

        {activeView === 'campaigns' && (
          <CampaignsView
            key={openCreatorOnMount ? 'creator-open' : 'creator-closed'}
            firebaseUser={firebaseUser}
            userAccount={userAccount}
            isAdmin={isAdmin}
            myProfiles={myProfiles}
            campaigns={allCampaigns}
            sentOffers={sentOffers}
            receivedOffers={receivedOffers}
            initialShowCreator={openCreatorOnMount}
            onCreateCampaign={handleCreateCampaign}
            onUpdateLocalApplicantStatus={handleUpdateLocalApplicantStatus}
            onRequireSignIn={() => handleNavigateView('account')}
            onOpenMarketplace={() => handleOpenMarketplace('Tümü')}
            onBackToLanding={() => handleNavigateView('landing')}
          />
        )}

        {activeView === 'account' && (
          <AccountHubView
            firebaseUser={firebaseUser}
            authLoading={authLoading}
            userAccount={userAccount}
            isAdmin={isAdmin}
            myProfiles={myProfiles}
            adminProfiles={adminProfiles}
            adminLeads={adminLeads}
            receivedOffers={receivedOffers}
            onSignInWithGoogle={handleSignInWithGoogle}
            onSignOut={handleSignOut}
            onAccountSaved={(acct) => setUserAccount(acct)}
            onNavigateMarketplace={() => handleOpenMarketplace('Tümü')}
            onNavigateCampaigns={() => handleNavigateView('campaigns')}
            onBackToLanding={() => handleNavigateView('landing')}
          />
        )}
      </div>

      <Footer onNavigateView={handleNavigateView} />

      <PropertyDetailDrawer
        property={selectedProperty}
        isShortlisted={
          selectedProperty ? shortlistIds.includes(selectedProperty.id) : false
        }
        isSignedIn={Boolean(firebaseUser)}
        onClose={handleCloseProperty}
        onToggleShortlist={handleToggleShortlist}
        onRequireSignIn={() => handleNavigateView('account')}
        onSendOffer={handleSendDirectOffer}
      />
    </div>
  );
}
