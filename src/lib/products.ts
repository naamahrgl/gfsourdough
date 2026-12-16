import type { Lang } from '../i18n/config';

export interface LocalizedText {
  en: string;
  he: string;
}

export interface VariantOption {
  id: string;
  label: LocalizedText;
  priceModifier?: number;
}

export interface Product {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  price: number;
  image: string;
  fulfillment: 'digital' | 'physical' | 'hybrid';
  pickupOnly?: boolean;
  isCourse?: boolean;
  courseLanguages?: Lang[];
  variantGroup?: {
    label: LocalizedText;
    options: VariantOption[];
  };
}

export const products: Product[] = [
  {
    id: 'weekly-sourdough-course-kit',
    name: { en: 'Sourdough Course Kit', he: 'ערכת קורס מחמצת' },
    description: {
      en: 'The full experience — a physical starter ready for weekly use and recipe notebook, plus digital course access.',
      he: 'החוויה המלאה — מחמצת פיזית ומחברת מתכונים, בתוספת גישה דיגיטלית לקורס.',
    },
    price: 89,
    image: '/brand/starter-sticker.png', // TODO: real product photo
    fulfillment: 'hybrid',
    courseLanguages: ['en', 'he'],
    isCourse: true,
    variantGroup: {
      label: { en: 'Sourdough type', he: 'סוג מחמצת' },
      
      options: [
        { id: 'weekly_wet', label: { en: 'living sourdough', he: 'מחמצת חיה' } },
        { id: 'weekly_dry', label: { en: 'dried sourdough', he: 'מחמצת יבשה' }, priceModifier: 5 },
      ],
    },
  },
  // ...same pattern for the other products
];