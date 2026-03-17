export interface DoorTypeInfo {
  id: string;
  label: string;
  pricePerM2: number;
  weightPerM2: number;
  description: string;
}

export interface MotorInfo {
  model: string;
  maxWeight: number;
  price: number;
}

export interface InstallationInfo {
  base: number;
  perM2: number;
}

export interface GuideInfo {
  id: string;
  label: string;
  pricePerMeter: number;
}

export interface SpacerTubeInfo {
  id: string;
  label: string;
  pricePerMeter: number;
}

export interface TelescopicGuideInfo {
  id: string;
  label: string;
  pricePerMeter: number;
}

export interface ShaftInfo {
  id: string;
  label: string;
  pricePerMeter: number;
}

export interface ControlUnitInfo {
  id: string;
  label: string;
  price: number;
}

export interface AccessoryInfo {
  id: string;
  label: string;
  price: number;
  calculationType: 'FIXED' | 'PER_METER_WIDTH' | 'PVC_SPECIAL' | 'SLAT_SPECIAL';
}

export interface QuoteData {
  width: number;
  height: number;
  typeId: string;
  guideId: string;
  spacerTubeId: string;
  telescopicGuideId: string;
  shaftId: string;
  controlUnitId: string;
  selectedAccessoryIds: string[];
  motorModel: string;
  includeInstallation: boolean;
  manualInstallationPrice: number;
  freightPrice: number;
  includePainting: boolean;
  discountPercentage: number;
  clientName: string;
  deliveryCity: string;
}

export interface QuoteResult {
  area: number;
  weight: number;
  doorPrice: number;
  motorPrice: number;
  guidePrice: number;
  spacerTubePrice: number;
  telescopicGuidePrice: number;
  shaftPrice: number;
  controlUnitPrice: number;
  accessoriesPrice: number;
  paintingPrice: number;
  freightPrice: number;
  installationPrice: number;
  subtotal: number;
  discountAmount: number;
  totalPrice: number;
  motorModel: string;
  recommendedMotorModel: string;
  recommendedGuideId: string;
  recommendedShaftId: string;
  recommendedAccessoryIds: string[];
}
