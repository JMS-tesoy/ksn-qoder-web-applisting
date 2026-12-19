/**
 * Land Finder: 10 local frontend-only property listings.
 * No database, API, authentication, or external website dependencies.
 * Prices, ownership claims and availability are advertised/unverified.
 */
import type { Listing } from '../types';

export type PropertyListing = {
  id: string;
  title: string;
  propertyType: string;
  listingType: 'For Sale';
  location: { barangay: string | null; municipality: string; province: string; country: string };
  landAreaSqm: number;
  askingPricePhp: number | null;
  pricePerSqmPhp: number | null;
  description: string;
  features: string[];
  accessibility: string[];
  legalDetails: string[];
  financialDetails: string[];
  paymentTerms: string[];
  amenities: { existing: string[]; advertisedOrUnconfirmed: string[]; planned: string[] };
  alternativeReportedValues: string[];
  verificationNotes: string[];
  images: string[];
  latitude: number | null;
  longitude: number | null;
  verificationStatus: 'needs_verification';
};

export const properties: PropertyListing[] = [
  {
    id: 'KSN02', title: '8,210 SQM Titled Farmland in Dauin', propertyType: 'Agricultural / Vacant Land', listingType: 'For Sale',
    location: { barangay: null, municipality: 'Dauin', province: 'Negros Oriental', country: 'Philippines' },
    landAreaSqm: 8210, askingPricePhp: 7000000, pricePerSqmPhp: 852.62,
    description: 'An 8,210-square-meter property in Dauin, Negros Oriental, accessible via a barangay road. Advertised as clean-titled with two registered owners. The land may offer opportunities for agricultural use, a private residence or future development, subject to applicable approvals.',
    features: ['Spacious landholding', 'Potential agricultural use', 'Potential residential development, subject to approvals'],
    accessibility: ['Located along a barangay road'],
    legalDetails: ['Clean title advertised; not independently verified', 'Two registered owners', 'Both registered owners must sign required transaction documents'],
    financialDetails: ['PHP 7,000,000 net to sellers', 'Buyer shoulders applicable taxes and transfer costs'],
    paymentTerms: [], amenities: { existing: [], advertisedOrUnconfirmed: [], planned: [] },
    alternativeReportedValues: [], verificationNotes: ['Exact barangay, GPS coordinates, frontage and title documents still unavailable', 'Photos are seller-supplied and not independently verified'],
    images: ['/images/listings/ksn02-1.jpg', '/images/listings/ksn02-2.jpg', '/images/listings/ksn02-3.jpg', '/images/listings/ksn02-4.jpg'],
    latitude: null, longitude: null, verificationStatus: 'needs_verification'
  },
  {
    id: 'KSN01', title: '11,503 SQM Overlooking Land in Bunga, Dauin', propertyType: 'Vacant Land', listingType: 'For Sale',
    location: { barangay: 'Bunga', municipality: 'Dauin', province: 'Negros Oriental', country: 'Philippines' },
    landAreaSqm: 11503, askingPricePhp: 10000000, pricePerSqmPhp: 869.34,
    description: 'An expansive 11,503-square-meter property in Bunga, Dauin, with overlooking views of the sea and Apo Island. It is situated along a cemented barangay road approximately 2.6 kilometers from the National Highway. Potential uses include residential development and long-term investment, subject to applicable approvals.',
    features: ['Overlooking sea views', 'Apo Island views', 'Residential development potential', 'Investment potential'],
    accessibility: ['Cemented barangay road', 'Approximately 2.6 km from National Highway'],
    legalDetails: ['Tax declaration only', 'Eight heirs involved', 'DENR patent reportedly not registered', 'Title processing required', 'Estimated title processing approximately two years; unverified'],
    financialDetails: [],
    paymentTerms: ['Proposed option A: 35% / 35% / 30%', 'Proposed option B: 40% / 40% / 20%', 'Payment milestones require confirmation'],
    amenities: { existing: [], advertisedOrUnconfirmed: [], planned: [] }, alternativeReportedValues: [],
    verificationNotes: ['Do not describe as clean-titled', 'Confirm title process, payment milestones, exact location and availability', 'Photos are seller-supplied and not independently verified'],
    images: ['/images/listings/ksn01-1.jpg', '/images/listings/ksn01-2.jpg', '/images/listings/ksn01-3.jpg'],
    latitude: null, longitude: null, verificationStatus: 'needs_verification'
  },
  {
    id: 'KSN-DB1', title: 'Exclusive Mountain and Ocean View Residential Lot in Dauin', propertyType: 'Residential Lot', listingType: 'For Sale',
    location: { barangay: null, municipality: 'Dauin', province: 'Negros Oriental', country: 'Philippines' },
    landAreaSqm: 1158, askingPricePhp: null, pricePerSqmPhp: null,
    description: 'A residential lot in a private community in Dauin with advertised views of the mountains, ocean and Apo Island. The development is described as having internal roads, a community water supply, security arrangements and recreational facilities. The exact lot area and price are conflicting and must be confirmed before publication.',
    features: ['Mountain views', 'Ocean views', 'Apo Island views', 'Private community setting', 'Residential or vacation-home potential'],
    accessibility: ['Cemented internal roads advertised'],
    legalDetails: [], financialDetails: ['Estimated HOA fee: PHP 2,500 to PHP 3,000 monthly; confirm'],
    paymentTerms: ['Advertised payment split: 35% / 35% / 30%', 'Confirm payment milestones'],
    amenities: { existing: [], advertisedOrUnconfirmed: ['Community water supply', 'Security facilities', 'Recreational facilities', 'Cemented internal roads'], planned: [] },
    alternativeReportedValues: ['Version A: 1,158 sqm; PHP 4,632,000; PHP 4,000/sqm', 'Version B: 1,000 sqm; PHP 3,500,000; PHP 3,500/sqm'],
    verificationNotes: ['PRICE AND AREA CONFLICT: do not present either as confirmed', 'Verify amenities, security, HOA, payment milestones and availability', 'Photos are seller-supplied and not independently verified'],
    images: ['/images/listings/ksn-db1-1.jpg', '/images/listings/ksn-db1-2.jpg', '/images/listings/ksn-db1-3.jpg', '/images/listings/ksn-db1-4.jpg', '/images/listings/ksn-db1-5.jpg', '/images/listings/ksn-db1-6.jpg', '/images/listings/ksn-db1-7.jpg'],
    latitude: null, longitude: null, verificationStatus: 'needs_verification'
  },
  {
    id: 'KSNOAC', title: '12,302 SQM Overlooking Development Land in Dauin', propertyType: 'Vacant Land', listingType: 'For Sale',
    location: { barangay: null, municipality: 'Dauin', province: 'Negros Oriental', country: 'Philippines' },
    landAreaSqm: 12302, askingPricePhp: 9226500, pricePerSqmPhp: 750,
    description: 'A spacious 12,302-square-meter property in Dauin with partial ocean and Apo Island views. The land is accessed by a cemented barangay road approximately 3.2 kilometers from the National Highway. It may be suitable for a private estate, residential development or long-term investment, subject to approvals.',
    features: ['Partial ocean views', 'Partial Apo Island views', 'Residential development potential', 'Investment potential'],
    accessibility: ['Cemented barangay road', 'Approximately 3.2 km from National Highway'],
    legalDetails: ['Two land titles advertised', 'Seven registered owners', 'Ownership documents require verification'],
    financialDetails: ['PHP 750/sqm net to sellers', 'Buyer shoulders applicable transaction expenses'], paymentTerms: [],
    amenities: { existing: [], advertisedOrUnconfirmed: [], planned: [] }, alternativeReportedValues: [],
    verificationNotes: ['Verify ownership, titles, precise location and availability', 'Photos are seller-supplied and not independently verified'],
    images: ['/images/listings/ksnoac-1.jpg', '/images/listings/ksnoac-2.jpg', '/images/listings/ksnoac-3.jpg', '/images/listings/ksnoac-4.jpg', '/images/listings/ksnoac-5.jpg', '/images/listings/ksnoac-6.jpg', '/images/listings/ksnoac-7.jpg', '/images/listings/ksnoac-8.jpg'],
    latitude: null, longitude: null, verificationStatus: 'needs_verification'
  },
  {
    id: 'KSN-Masaplod1', title: '1,014 SQM Premium Mountain and Ocean View Lot in Dauin', propertyType: 'Residential Lot', listingType: 'For Sale',
    location: { barangay: null, municipality: 'Dauin', province: 'Negros Oriental', country: 'Philippines' },
    landAreaSqm: 1014, askingPricePhp: 2484300, pricePerSqmPhp: 2450,
    description: 'A 1,014-square-meter lot in Dauin in an elevated natural setting with mountain views and glimpses of the ocean. It is approximately 1.4 kilometers from the National Highway and 400 meters from Million Dollar View Road. The site may suit a private residence or vacation home, subject to approvals.',
    features: ['Mountain views', 'Ocean glimpses', 'Elevated location', 'Natural surroundings', 'Residential development potential'],
    accessibility: ['Approximately 1.4 km from National Highway', 'Approximately 400 m from Million Dollar View Road'],
    legalDetails: [], financialDetails: ['Standard lots advertised at PHP 2,450/sqm', 'Premium elevated lots advertised at PHP 3,950/sqm', 'The 1,014 sqm listing is priced at the standard rate'],
    paymentTerms: [], amenities: { existing: [], advertisedOrUnconfirmed: [], planned: [] }, alternativeReportedValues: [],
    verificationNotes: ['Do not apply premium pricing to this lot without confirmation', 'Verify exact lot position and title status', 'Photos are seller-supplied and not independently verified'],
    images: ['/images/listings/ksn-masaplod1-1.jpg', '/images/listings/ksn-masaplod1-2.jpg', '/images/listings/ksn-masaplod1-3.jpg'],
    latitude: null, longitude: null, verificationStatus: 'needs_verification'
  },
  {
    id: 'KSNBSL', title: '1,843 SQM Coastal Property Near the Beach in Dauin', propertyType: 'Coastal Land', listingType: 'For Sale',
    location: { barangay: null, municipality: 'Dauin', province: 'Negros Oriental', country: 'Philippines' },
    landAreaSqm: 1843, askingPricePhp: null, pricePerSqmPhp: null,
    description: 'A 1,843-square-meter coastal property in Dauin, described as the second lot from the beach. It is approximately 330 meters from the National Highway via an approximately six-meter-wide unpaved barangay road. Potential uses include a coastal home, vacation property, rental investment or tourism-related development, subject to approvals.',
    features: ['Second lot from the beach', 'Coastal surroundings', 'Private residence potential', 'Vacation-home potential', 'Rental or tourism development potential, subject to approvals'],
    accessibility: ['Approximately 330 m from National Highway', 'Approximately 6-meter-wide unpaved barangay road'],
    legalDetails: ['Original title advertised', 'One registered owner', 'Title documents require verification'],
    financialDetails: ['One description says the lower price is negotiable'], paymentTerms: [],
    amenities: { existing: [], advertisedOrUnconfirmed: [], planned: [] },
    alternativeReportedValues: ['Displayed asking price: PHP 9,000,000', 'Alternative description price: PHP 7,500,000 negotiable'],
    verificationNotes: ['PRICE CONFLICT: confirm final asking price before displaying as confirmed', 'Verify beach access and ownership', 'Photos are seller-supplied and not independently verified'],
    images: ['/images/listings/ksnbsl-1.jpg', '/images/listings/ksnbsl-2.jpg', '/images/listings/ksnbsl-3.jpg'],
    latitude: null, longitude: null, verificationStatus: 'needs_verification'
  },
  {
    id: 'KSNC1', title: '233 SQM Commercial Lot Along National Highway in Dauin', propertyType: 'Commercial Land', listingType: 'For Sale',
    location: { barangay: null, municipality: 'Dauin', province: 'Negros Oriental', country: 'Philippines' },
    landAreaSqm: 233, askingPricePhp: 2330000, pricePerSqmPhp: 10000,
    description: 'A 233-square-meter roadside commercial property in Dauin with approximately 18.11 meters of frontage along the National Highway. The location provides visibility and access amid surrounding residential and commercial activity. Potential uses include retail, dining, office or service businesses, subject to zoning and permits.',
    features: ['Approximately 18.11 m highway frontage', 'National Highway exposure', 'Roadside commercial setting', 'Nearby residential and commercial activity', 'Potential retail, restaurant, cafe, office or service use, subject to permits'],
    accessibility: ['Frontage along National Highway'], legalDetails: ['Proposed uses subject to zoning and government approvals'],
    financialDetails: [], paymentTerms: [], amenities: { existing: [], advertisedOrUnconfirmed: [], planned: [] }, alternativeReportedValues: [],
    verificationNotes: ['Verify zoning, exact boundaries, ownership and current availability', 'Photos are seller-supplied and not independently verified'],
    images: ['/images/listings/ksnc1-1.jpg', '/images/listings/ksnc1-2.jpg'],
    latitude: null, longitude: null, verificationStatus: 'needs_verification'
  },
  {
    id: 'KSNA', title: '8,019 SQM Ocean and Apo Island View Land in Anhawan', propertyType: 'Vacant Land', listingType: 'For Sale',
    location: { barangay: 'Anhawan', municipality: 'Dauin', province: 'Negros Oriental', country: 'Philippines' },
    landAreaSqm: 8019, askingPricePhp: 5212350, pricePerSqmPhp: 650,
    description: 'An 8,019-square-meter offered portion of a larger 16,547-square-meter property in Anhawan, Dauin. The land offers ocean and Apo Island views in tropical countryside surroundings. It is approximately seven kilometers from the National Highway and around 200 meters from a cemented barangay road, with partially cemented access.',
    features: ['Ocean views', 'Apo Island views', 'Tropical countryside setting', 'Residential or long-term investment potential', 'Offered portion of larger property'],
    accessibility: ['Approximately 7 km from National Highway', 'Approximately 200 m from cemented barangay road', 'Partially cemented access'],
    legalDetails: ['Offered area: 8,019 sqm; parent property: 16,547 sqm', 'Subdivision/portion documentation needs verification'],
    financialDetails: [], paymentTerms: [], amenities: { existing: [], advertisedOrUnconfirmed: [], planned: [] }, alternativeReportedValues: [],
    verificationNotes: ['Do not display 16,547 sqm as the offered lot area', 'Verify boundaries and title documentation', 'Photos are seller-supplied and not independently verified'],
    images: ['/images/listings/ksna-1.jpg', '/images/listings/ksna-2.jpg', '/images/listings/ksna-3.jpg', '/images/listings/ksna-4.jpg'],
    latitude: null, longitude: null, verificationStatus: 'needs_verification'
  },
  {
    id: 'KSNBL', title: '443 SQM Beachside Property in Bacong, Negros Oriental', propertyType: 'Coastal Land', listingType: 'For Sale',
    location: { barangay: 'West Poblacion', municipality: 'Bacong', province: 'Negros Oriental', country: 'Philippines' },
    landAreaSqm: 443, askingPricePhp: 6000000, pricePerSqmPhp: 13544.02,
    description: 'A 443-square-meter beachside property in Bacong, Negros Oriental, set near the sea amid tropical coastal surroundings. Access is via a cemented barangay road. It is approximately one kilometer from the National Highway and 4.8 kilometers from Robinsons Mall Dumaguete. Potential uses include a private home, vacation property or rental investment, subject to approvals.',
    features: ['Beachside coastal setting', 'Ocean surroundings', 'Coconut trees in surrounding landscape', 'Private residence potential', 'Vacation or rental property potential', 'Boutique accommodation potential, subject to approvals'],
    accessibility: ['Cemented barangay road', 'Approximately 1 km from National Highway', 'Approximately 4.8 km from Robinsons Mall Dumaguete'],
    legalDetails: ['Clean title advertised', 'One registered owner', 'Ownership documents require verification'],
    financialDetails: [], paymentTerms: [], amenities: { existing: [], advertisedOrUnconfirmed: [], planned: [] }, alternativeReportedValues: [],
    verificationNotes: ['Verify beach access, title and current availability', 'Photos are seller-supplied and not independently verified'],
    images: ['/images/listings/ksnbl-1.jpg', '/images/listings/ksnbl-2.jpg', '/images/listings/ksnbl-3.jpg', '/images/listings/ksnbl-4.jpg', '/images/listings/ksnbl-5.jpg'],
    latitude: null, longitude: null, verificationStatus: 'needs_verification'
  },
  {
    id: 'KSNMTD-1', title: '6,542 SQM Apo Island and Mindanao Sea View Land in Dauin', propertyType: 'Vacant Land', listingType: 'For Sale',
    location: { barangay: null, municipality: 'Dauin', province: 'Negros Oriental', country: 'Philippines' },
    landAreaSqm: 6542, askingPricePhp: 6542000, pricePerSqmPhp: 1000,
    description: 'A 6,542-square-meter property in Dauin with views of Apo Island and the Mindanao Sea. Located approximately 4.7 kilometers from the National Highway, it is accessible via a cemented barangay road. It may be suitable for a private residential estate, vacation property or long-term investment, subject to approvals.',
    features: ['Apo Island views', 'Mindanao Sea views', 'Scenic surroundings', 'Residential or vacation-property potential', 'Investment potential'],
    accessibility: ['Approximately 4.7 km from National Highway', 'Cemented barangay road access'],
    legalDetails: ['Mother title', 'Four registered owners', 'Individual title processing required', 'Estimated title processing: 6 to 12 months; unverified'],
    financialDetails: [], paymentTerms: [], amenities: { existing: [], advertisedOrUnconfirmed: [], planned: [] }, alternativeReportedValues: [],
    verificationNotes: ['Do not label as individually titled', 'Confirm title process, exact location and availability', 'Photos are seller-supplied and not independently verified'],
    images: ['/images/listings/ksnmtd-1-1.jpg', '/images/listings/ksnmtd-1-2.jpg', '/images/listings/ksnmtd-1-3.jpg', '/images/listings/ksnmtd-1-4.jpg'],
    latitude: null, longitude: null, verificationStatus: 'needs_verification'
  }
];

const PROPERTY_TYPE_MAP: Record<string, Listing['propertyType']> = {
  'Agricultural / Vacant Land': 'Agricultural Land',
  'Vacant Land': 'Vacant Land',
  'Residential Lot': 'Residential Lot',
  'Coastal Land': 'Coastal Land',
  'Commercial Land': 'Commercial Lot',
};

export function toListing(property: PropertyListing, index: number): Listing {
  return {
    id: property.id,
    slug: property.id.toLowerCase(),
    title: property.title,
    city: property.location.municipality,
    barangay: property.location.barangay,
    province: property.location.province,
    price: property.askingPricePhp,
    pricePerSqm: property.pricePerSqmPhp,
    areaSqm: property.landAreaSqm,
    propertyType: PROPERTY_TYPE_MAP[property.propertyType] ?? 'Residential Lot',
    description: property.description,
    features: property.features,
    images: property.images,
    featured: index < 6,
    isNew: false,
    accessibility: property.accessibility,
    legalDetails: property.legalDetails,
    financialDetails: property.financialDetails,
    paymentTerms: property.paymentTerms,
    amenities: property.amenities,
    alternativeReportedValues: property.alternativeReportedValues,
    verificationNotes: property.verificationNotes,
    verificationStatus: property.verificationStatus,
    latitude: property.latitude,
    longitude: property.longitude,
  };
}
