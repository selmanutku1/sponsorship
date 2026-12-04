import {
  Timestamp,
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  AccountType,
  CampaignApplicant,
  CampaignBrief,
  ConsultationLead,
  DirectOffer,
  EntityType,
  SponsorshipProperty,
  SportCategory,
  UserAccount,
  VerificationStatus,
} from '../types/sponsorship';
import { OperationType, db, handleFirestoreError } from './config';

type ValidSport = Exclude<SportCategory, 'Tümü'>;

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function formatRelativeTime(ts?: Timestamp | null): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Az önce';
  const diffMs = Date.now() - ts.toDate().getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 2) return 'Az önce';
  if (mins < 60) return `${mins} dk önce`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} saat önce`;
  const days = Math.floor(hours / 24);
  return `${days} gün önce`;
}

export function estimateStartingBudget(
  followers: number,
  engagementRate: number,
  entityType: EntityType
): number {
  const baseCpm = entityType === 'Sporcu' ? 6.5 : entityType === 'Kulüp' ? 14 : 18;
  const engMultiplier = Math.max(0.8, Math.min(2.4, engagementRate / 3.5));
  const raw = (followers / 1000) * baseCpm * engMultiplier;
  const rounded = Math.round(raw / 100) * 100;
  return Math.max(500, Math.min(250000, rounded));
}

export function mapDocToProperty(
  id: string,
  data: Record<string, unknown>
): SponsorshipProperty {
  const sport = (data.sport as ValidSport) || 'Basketbol';
  const entityType = (data.entityType as EntityType) || 'Sporcu';
  const startingBudgetUsd = Number(data.startingBudgetUsd) || 2500;
  const totalFollowers = Number(data.totalFollowers) || 25000;
  const engagementRate = Number(data.engagementRate) || 4.0;
  const channels =
    Array.isArray(data.channels) && data.channels.length > 0
      ? (data.channels as string[])
      : ['Instagram'];
  const name = String(data.name || 'Sporcu Profili');
  const verificationStatus: VerificationStatus =
    data.verificationStatus === 'Doğrulandı' ? 'Doğrulandı' : 'Doğrulama Bekliyor';

  const toneBySport: Record<ValidSport, SponsorshipProperty['accentTone']> = {
    Basketbol: 'emerald',
    Futbol: 'emerald',
    Tenis: 'clay',
    Atletizm: 'navy',
    'Motor Sporları': 'slate',
    Voleybol: 'emerald',
    Espor: 'navy',
  };

  return {
    id,
    ownerId: String(data.ownerId || ''),
    managerName: String(data.managerName || ''),
    socialHandle: String(data.socialHandle || ''),
    visibility: data.visibility === 'draft' ? 'draft' : 'public',
    verificationStatus,
    isFirestoreDoc: true,
    name,
    roleOrLeague: String(data.roleOrLeague || `${sport} · Profesyonel`),
    entityType,
    sport,
    location: String(data.location || 'İstanbul, TR'),
    countryCode: 'TR',
    imageAlt: `${name} — ${sport} sponsorluk profili`,
    accentTone: toneBySport[sport] ?? 'emerald',
    totalFollowers,
    engagementRate,
    startingBudgetUsd,
    avgCpViewUsd: Number(Math.max(0.008, Math.min(0.045, 0.09 / Math.max(1.5, engagementRate))).toFixed(3)),
    responseHours: 6,
    verifiedSince: verificationStatus === 'Doğrulandı' ? '2026' : 'İncelemede',
    bio: String(data.bio || ''),
    channels,
    pastBrands: ['Sponsorship Üyesi'],
    ageDemographics: [
      { label: '18–24', percentage: 37 },
      { label: '25–34', percentage: 39 },
      { label: '35–44', percentage: 17 },
      { label: '45+', percentage: 7 },
    ],
    topMarkets: [
      { label: 'Türkiye', percentage: 72 },
      { label: 'Avrupa', percentage: 20 },
      { label: 'Diğer', percentage: 8 },
    ],
    deliverables: [
      {
        id: `${id}-d1`,
        label: `${channels[0]} İçerik Paketi (Reels / Video + Hikaye)`,
        priceUsd: startingBudgetUsd,
        turnaround: '5 iş günü',
      },
      {
        id: `${id}-d2`,
        label: 'Çoklu Kanal Lansman Serisi (30 Gün Kullanım)',
        priceUsd: Math.round((startingBudgetUsd * 1.8) / 100) * 100,
        turnaround: '10 iş günü',
      },
      {
        id: `${id}-d3`,
        label: 'Sezonluk Marka Elçiliği ve Etkinlik Katılımı',
        priceUsd: Math.round((startingBudgetUsd * 4.5) / 100) * 100,
        turnaround: 'Özel takvim',
      },
    ],
  };
}

export async function getUserAccount(uid: string): Promise<UserAccount | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: String(d.uid),
      email: String(d.email),
      displayName: String(d.displayName),
      accountType: (d.accountType as AccountType) || 'brand',
      companyOrOrg: String(d.companyOrOrg || ''),
      industryOrSport: String(d.industryOrSport || ''),
      websiteUrl: String(d.websiteUrl || ''),
      onboardingCompleted: Boolean(d.onboardingCompleted),
      shortlistIds: Array.isArray(d.shortlistIds) ? (d.shortlistIds as string[]) : [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserAccount(
  uid: string,
  email: string,
  payload: {
    displayName: string;
    accountType: AccountType;
    companyOrOrg: string;
    industryOrSport: string;
    websiteUrl: string;
    onboardingCompleted: boolean;
    shortlistIds?: string[];
  },
  isExisting: boolean
): Promise<void> {
  const path = `users/${uid}`;
  const safeDisplayName = clampString(payload.displayName || 'Sponsorship Üyesi', 80);
  const finalDisplayName = safeDisplayName.length >= 2 ? safeDisplayName : 'Üye';
  const safeShortlist = (payload.shortlistIds ?? []).slice(0, 50);

  try {
    if (isExisting) {
      await updateDoc(doc(db, 'users', uid), {
        displayName: finalDisplayName,
        accountType: payload.accountType,
        companyOrOrg: clampString(payload.companyOrOrg, 100),
        industryOrSport: clampString(payload.industryOrSport, 60),
        websiteUrl: clampString(payload.websiteUrl, 200),
        onboardingCompleted: payload.onboardingCompleted,
        shortlistIds: safeShortlist,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'users', uid), {
        uid,
        email: clampString(email, 160),
        displayName: finalDisplayName,
        accountType: payload.accountType,
        companyOrOrg: clampString(payload.companyOrOrg, 100),
        industryOrSport: clampString(payload.industryOrSport, 60),
        websiteUrl: clampString(payload.websiteUrl, 200),
        onboardingCompleted: payload.onboardingCompleted,
        shortlistIds: safeShortlist,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function updateUserShortlist(
  uid: string,
  shortlistIds: string[]
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      shortlistIds: shortlistIds.slice(0, 50),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribePublicProfiles(
  onData: (profiles: SponsorshipProperty[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'profiles';
  const q = query(collection(db, path), where('visibility', '==', 'public'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapDocToProperty(d.id, d.data()));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // surfaced to console and optional caller callback
      }
    }
  );
}

export function subscribeMyProfiles(
  uid: string,
  onData: (profiles: SponsorshipProperty[]) => void
): Unsubscribe {
  const path = 'profiles';
  const q = query(collection(db, path), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => mapDocToProperty(d.id, d.data())));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // handled
      }
    }
  );
}

export function subscribeAdminAllProfiles(
  onData: (profiles: SponsorshipProperty[]) => void
): Unsubscribe {
  const path = 'profiles';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      onData(snapshot.docs.map((d) => mapDocToProperty(d.id, d.data())));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // handled
      }
    }
  );
}

export async function createTalentProfile(
  ownerId: string,
  payload: {
    managerName: string;
    name: string;
    roleOrLeague: string;
    entityType: EntityType;
    sport: ValidSport;
    location: string;
    bio: string;
    socialHandle: string;
    totalFollowers: number;
    engagementRate: number;
    startingBudgetUsd: number;
    channels: string[];
    visibility: 'public' | 'draft';
  }
): Promise<string> {
  const id = makeDocId('prof');
  const path = `profiles/${id}`;
  const channels = payload.channels.length > 0 ? payload.channels.slice(0, 8) : ['Instagram'];
  try {
    await setDoc(doc(db, 'profiles', id), {
      ownerId,
      managerName: clampString(payload.managerName, 80),
      name: clampString(payload.name, 80),
      roleOrLeague: clampString(payload.roleOrLeague, 100),
      entityType: payload.entityType,
      sport: payload.sport,
      location: clampString(payload.location, 80),
      bio: clampString(payload.bio, 600),
      socialHandle: clampString(payload.socialHandle, 80),
      totalFollowers: Math.max(100, Math.min(500000000, Math.round(payload.totalFollowers))),
      engagementRate: Math.max(0.1, Math.min(50, Number(payload.engagementRate.toFixed(1)))),
      startingBudgetUsd: Math.max(250, Math.min(2000000, Math.round(payload.startingBudgetUsd))),
      channels: channels.map((c) => clampString(c, 60)),
      visibility: payload.visibility,
      verificationStatus: 'Doğrulama Bekliyor',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminUpdateProfileVerification(
  profileId: string,
  verificationStatus: VerificationStatus
): Promise<void> {
  const path = `profiles/${profileId}`;
  try {
    await updateDoc(doc(db, 'profiles', profileId), {
      verificationStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribePublicCampaigns(
  onData: (campaigns: CampaignBrief[]) => void
): Unsubscribe {
  const path = 'campaigns';
  const q = query(
    collection(db, path),
    where('status', 'in', ['Yayında', 'Değerlendirmede'])
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: CampaignBrief[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId || ''),
          isFirestoreDoc: true,
          title: String(data.title || ''),
          brandName: String(data.brandName || ''),
          objective: String(data.objective || ''),
          sports: Array.isArray(data.sports) ? (data.sports as string[]) : [],
          channels: Array.isArray(data.channels) ? (data.channels as string[]) : [],
          budgetUsd: Number(data.budgetUsd) || 1000,
          deadline: String(data.deadline || ''),
          status: (data.status as CampaignBrief['status']) || 'Yayında',
          deliverableSummary: String(data.deliverableSummary || ''),
          applicants: [],
          createdAt: formatRelativeTime(data.createdAt as Timestamp | null),
        };
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // handled
      }
    }
  );
}

export async function createFirestoreCampaign(
  ownerId: string,
  payload: {
    title: string;
    brandName: string;
    objective: string;
    sports: string[];
    channels: string[];
    budgetUsd: number;
    deadline: string;
    deliverableSummary: string;
  }
): Promise<string> {
  const id = makeDocId('camp');
  const path = `campaigns/${id}`;
  try {
    await setDoc(doc(db, 'campaigns', id), {
      ownerId,
      title: clampString(payload.title, 120),
      brandName: clampString(payload.brandName, 80),
      objective: clampString(payload.objective, 600),
      sports: (payload.sports.length > 0 ? payload.sports : ['Basketbol']).slice(0, 7),
      channels: (payload.channels.length > 0 ? payload.channels : ['Instagram Reels']).slice(0, 8),
      budgetUsd: Math.max(1000, Math.min(5000000, Math.round(payload.budgetUsd))),
      deadline: clampString(payload.deadline, 20),
      status: 'Yayında',
      deliverableSummary: clampString(payload.deliverableSummary, 240),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeCampaignApplications(
  campaignId: string,
  uid: string,
  isCampaignOwner: boolean,
  isAdmin: boolean,
  onData: (apps: CampaignApplicant[]) => void
): Unsubscribe {
  const path = `campaigns/${campaignId}/applications`;
  const colRef = collection(db, 'campaigns', campaignId, 'applications');
  const q = isAdmin
    ? colRef
    : isCampaignOwner
      ? query(colRef, where('campaignOwnerId', '==', uid))
      : query(colRef, where('applicantUid', '==', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const apps: CampaignApplicant[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          campaignId: String(data.campaignId || campaignId),
          campaignOwnerId: String(data.campaignOwnerId || ''),
          applicantUid: String(data.applicantUid || ''),
          propertyId: String(data.propertyId || ''),
          propertyName: String(data.propertyName || ''),
          sport: (data.sport as ValidSport) || 'Basketbol',
          followers: Number(data.followers) || 1000,
          engagementRate: Number(data.engagementRate) || 3.5,
          proposedFeeUsd: Number(data.proposedFeeUsd) || 1000,
          pitchNote: String(data.pitchNote || ''),
          status: (data.status as CampaignApplicant['status']) || 'Beklemede',
        };
      });
      onData(apps);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // handled
      }
    }
  );
}

export async function submitCampaignApplication(
  campaignId: string,
  campaignOwnerId: string,
  applicantUid: string,
  payload: {
    propertyId: string;
    propertyName: string;
    sport: ValidSport;
    followers: number;
    engagementRate: number;
    proposedFeeUsd: number;
    pitchNote: string;
  }
): Promise<string> {
  const id = makeDocId('app');
  const path = `campaigns/${campaignId}/applications/${id}`;
  try {
    await setDoc(doc(db, 'campaigns', campaignId, 'applications', id), {
      campaignId,
      campaignOwnerId,
      applicantUid,
      propertyId: clampString(payload.propertyId, 128),
      propertyName: clampString(payload.propertyName, 80),
      sport: payload.sport,
      followers: Math.max(100, Math.min(500000000, Math.round(payload.followers))),
      engagementRate: Math.max(0.1, Math.min(50, Number(payload.engagementRate.toFixed(1)))),
      proposedFeeUsd: Math.max(250, Math.min(2000000, Math.round(payload.proposedFeeUsd))),
      pitchNote: clampString(payload.pitchNote, 600),
      status: 'Beklemede',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateFirestoreApplicationStatus(
  campaignId: string,
  applicationId: string,
  status: CampaignApplicant['status']
): Promise<void> {
  const path = `campaigns/${campaignId}/applications/${applicationId}`;
  try {
    await updateDoc(doc(db, 'campaigns', campaignId, 'applications', applicationId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeSentOffers(
  uid: string,
  onData: (offers: DirectOffer[]) => void
): Unsubscribe {
  const path = 'offers';
  const q = query(collection(db, path), where('brandUid', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            brandUid: String(data.brandUid || ''),
            brandName: String(data.brandName || ''),
            recipientUid: String(data.recipientUid || ''),
            propertyId: String(data.propertyId || ''),
            propertyName: String(data.propertyName || ''),
            sport: String(data.sport || ''),
            deliverableLabel: String(data.deliverableLabel || ''),
            budgetUsd: Number(data.budgetUsd) || 1000,
            campaignNote: String(data.campaignNote || ''),
            createdAt: formatRelativeTime(data.createdAt as Timestamp | null),
            escrowStatus:
              (data.escrowStatus as DirectOffer['escrowStatus']) ||
              'Emanet Onayı Bekliyor',
          };
        })
      );
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // handled
      }
    }
  );
}

export function subscribeReceivedOffers(
  uid: string,
  onData: (offers: DirectOffer[]) => void
): Unsubscribe {
  const path = 'offers';
  const q = query(collection(db, path), where('recipientUid', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            brandUid: String(data.brandUid || ''),
            brandName: String(data.brandName || ''),
            recipientUid: String(data.recipientUid || ''),
            propertyId: String(data.propertyId || ''),
            propertyName: String(data.propertyName || ''),
            sport: String(data.sport || ''),
            deliverableLabel: String(data.deliverableLabel || ''),
            budgetUsd: Number(data.budgetUsd) || 1000,
            campaignNote: String(data.campaignNote || ''),
            createdAt: formatRelativeTime(data.createdAt as Timestamp | null),
            escrowStatus:
              (data.escrowStatus as DirectOffer['escrowStatus']) ||
              'Emanet Onayı Bekliyor',
          };
        })
      );
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // handled
      }
    }
  );
}

export async function createFirestoreOffer(
  brandUid: string,
  brandName: string,
  payload: {
    recipientUid: string;
    propertyId: string;
    propertyName: string;
    sport: string;
    deliverableLabel: string;
    budgetUsd: number;
    campaignNote: string;
  }
): Promise<string> {
  const id = makeDocId('offer');
  const path = `offers/${id}`;
  try {
    await setDoc(doc(db, 'offers', id), {
      brandUid,
      brandName: clampString(brandName || 'Marka Hesabı', 80),
      recipientUid: clampString(payload.recipientUid || 'platform-curated-roster', 128),
      propertyId: clampString(payload.propertyId, 128),
      propertyName: clampString(payload.propertyName, 80),
      sport: clampString(payload.sport, 40),
      deliverableLabel: clampString(payload.deliverableLabel, 140),
      budgetUsd: Math.max(250, Math.min(2000000, Math.round(payload.budgetUsd))),
      campaignNote: clampString(payload.campaignNote, 600),
      escrowStatus: 'Emanet Onayı Bekliyor',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateFirestoreOfferStatus(
  offerId: string,
  escrowStatus: DirectOffer['escrowStatus']
): Promise<void> {
  const path = `offers/${offerId}`;
  try {
    await updateDoc(doc(db, 'offers', offerId), {
      escrowStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createFirestoreConsultationLead(payload: {
  name: string;
  email: string;
  company: string;
  plan: string;
  budgetRange: string;
}): Promise<string> {
  const id = makeDocId('lead');
  const path = `consultationLeads/${id}`;
  try {
    await setDoc(doc(db, 'consultationLeads', id), {
      name: clampString(payload.name, 80),
      email: clampString(payload.email, 160),
      company: clampString(payload.company, 100),
      plan: clampString(payload.plan, 60),
      budgetRange: clampString(payload.budgetRange, 60),
      status: 'Yeni',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeAdminLeads(
  onUpdate: (leads: ConsultationLead[]) => void
): Unsubscribe {
  const q = query(collection(db, 'consultationLeads'));
  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt as Timestamp | undefined;
        return {
          sortMs: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : 0,
          item: {
            id: d.id,
            name: String(data.name || ''),
            email: String(data.email || ''),
            company: String(data.company || ''),
            plan: String(data.plan || ''),
            budgetRange: String(data.budgetRange || ''),
            status:
              data.status === 'İletişime Geçildi' || data.status === 'Tamamlandı'
                ? data.status
                : 'Yeni',
            createdAt: formatRelativeTime(ts),
          } as ConsultationLead,
        };
      });
      rows.sort((a, b) => b.sortMs - a.sortMs);
      onUpdate(rows.map((r) => r.item));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'consultationLeads');
      } catch {
        // handled
      }
    }
  );
}

export async function updateFirestoreLeadStatus(
  leadId: string,
  status: ConsultationLead['status']
): Promise<void> {
  const path = `consultationLeads/${leadId}`;
  try {
    await updateDoc(doc(db, 'consultationLeads', leadId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
