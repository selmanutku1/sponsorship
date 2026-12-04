export type EntityType = 'Sporcu' | 'Kulüp' | 'Etkinlik';

export type AccountType = 'brand' | 'athlete' | 'agent' | 'team_event';

export type VerificationStatus = 'Doğrulama Bekliyor' | 'Doğrulandı';

export type SportCategory =
  | 'Tümü'
  | 'Basketbol'
  | 'Futbol'
  | 'Tenis'
  | 'Atletizm'
  | 'Motor Sporları'
  | 'Voleybol'
  | 'Espor';

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  accountType: AccountType;
  companyOrOrg: string;
  industryOrSport: string;
  websiteUrl: string;
  onboardingCompleted: boolean;
  shortlistIds: string[];
}

export interface DeliverableOption {
  id: string;
  label: string;
  priceUsd: number;
  turnaround: string;
}

export interface AudienceDemographic {
  label: string;
  percentage: number;
}

export interface SponsorshipProperty {
  id: string;
  ownerId?: string;
  managerName?: string;
  socialHandle?: string;
  visibility?: 'public' | 'draft';
  verificationStatus?: VerificationStatus;
  isFirestoreDoc?: boolean;
  name: string;
  roleOrLeague: string;
  entityType: EntityType;
  sport: Exclude<SportCategory, 'Tümü'>;
  location: string;
  countryCode: string;
  imageUrl?: string;
  imageAlt: string;
  accentTone: 'emerald' | 'slate' | 'clay' | 'navy';
  totalFollowers: number;
  engagementRate: number;
  startingBudgetUsd: number;
  avgCpViewUsd: number;
  responseHours: number;
  verifiedSince: string;
  bio: string;
  channels: string[];
  pastBrands: string[];
  ageDemographics: AudienceDemographic[];
  topMarkets: AudienceDemographic[];
  deliverables: DeliverableOption[];
  featured?: boolean;
}

export interface CampaignApplicant {
  id: string;
  campaignId?: string;
  campaignOwnerId?: string;
  applicantUid?: string;
  propertyId: string;
  propertyName: string;
  sport: Exclude<SportCategory, 'Tümü'>;
  followers: number;
  engagementRate: number;
  proposedFeeUsd: number;
  pitchNote: string;
  status: 'Beklemede' | 'Kısa Listede' | 'Onaylandı' | 'Reddedildi';
}

export interface CampaignBrief {
  id: string;
  ownerId?: string;
  isFirestoreDoc?: boolean;
  title: string;
  brandName: string;
  objective: string;
  sports: string[];
  channels: string[];
  budgetUsd: number;
  deadline: string;
  status: 'Yayında' | 'Değerlendirmede' | 'Tamamlandı';
  deliverableSummary: string;
  applicants: CampaignApplicant[];
  createdAt: string;
}

export interface DirectOffer {
  id: string;
  brandUid?: string;
  brandName?: string;
  recipientUid?: string;
  propertyId: string;
  propertyName: string;
  sport: string;
  deliverableLabel: string;
  budgetUsd: number;
  campaignNote: string;
  createdAt: string;
  escrowStatus:
    | 'Emanet Onayı Bekliyor'
    | 'Emanet Hesabında Güvende'
    | 'Tamamlandı'
    | 'İptal Edildi';
}

export interface CaseStudy {
  id: string;
  brand: string;
  sector: string;
  title: string;
  summary: string;
  primaryMetricValue: string;
  primaryMetricLabel: string;
  secondaryMetricValue: string;
  secondaryMetricLabel: string;
  timeframe: string;
  imageUrl: string;
  imageAlt: string;
  quote: string;
  quoteAuthor?: string;
  quoteRole: string;
}

export interface PricingTier {
  id: string;
  name: string;
  audience: string;
  monthlyUsd: number;
  annualMonthlyUsd: number;
  summary: string;
  ctaLabel: string;
  highlighted?: boolean;
  highlights: string[];
}

export interface ConsultationLead {
  id: string;
  name: string;
  email: string;
  company: string;
  plan: string;
  budgetRange: string;
  status: 'Yeni' | 'İletişime Geçildi' | 'Tamamlandı';
  createdAt: string;
}
