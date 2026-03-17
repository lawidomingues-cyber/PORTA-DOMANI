import { DoorTypeInfo, MotorInfo, InstallationInfo, GuideInfo, SpacerTubeInfo, TelescopicGuideInfo, ShaftInfo, ControlUnitInfo, AccessoryInfo } from './types';

export const DEFAULT_DOOR_TYPES: DoorTypeInfo[] = [
  { id: 'CHAPA_24', label: 'Chapa #24', pricePerM2: 160, weightPerM2: 6.5, description: 'Fechada (0.60mm)' },
  { id: 'CHAPA_22', label: 'Chapa #22', pricePerM2: 190, weightPerM2: 8.0, description: 'Fechada (0.75mm)' },
  { id: 'CHAPA_20', label: 'Chapa #20', pricePerM2: 230, weightPerM2: 10.0, description: 'Fechada (0.90mm)' },
  { id: 'CHAPA_24_TRANSVISION', label: 'Chapa #24 Transvision', pricePerM2: 210, weightPerM2: 6.0, description: 'Microperfurada (0.60mm)' },
  { id: 'CHAPA_22_TRANSVISION', label: 'Chapa #22 Transvision', pricePerM2: 240, weightPerM2: 7.5, description: 'Microperfurada (0.75mm)' },
  { id: 'CHAPA_20_TRANSVISION', label: 'Chapa #20 Transvision', pricePerM2: 280, weightPerM2: 9.5, description: 'Microperfurada (0.90mm)' },
  { id: 'GRELHA_MATA_JUNTA', label: 'Grelha ou Mata Junta', pricePerM2: 250, weightPerM2: 8.5, description: 'Tipo Grelha' },
];

export const DEFAULT_MOTORS: MotorInfo[] = [
  { maxWeight: 200, price: 1200, model: 'Kit AC 200 kgs 220 V' },
  { maxWeight: 300, price: 1400, model: 'Kit AC 300 kgs 220 V' },
  { maxWeight: 400, price: 1600, model: 'Kit AC 400 Kgs 220 V' },
  { maxWeight: 500, price: 1800, model: 'Kit AC 500 Kgs 220 V' },
  { maxWeight: 600, price: 2100, model: 'Kit AC 600 kgs 220 V' },
  { maxWeight: 700, price: 2500, model: 'Kit AC 700 Kgs 220 V' },
  { maxWeight: 800, price: 3000, model: 'Kit AC 800 Kgs 220 V' },
  { maxWeight: 1000, price: 4200, model: 'Kit AC 1000 Kgs 220 V' },
  { maxWeight: 1300, price: 5500, model: 'Kit AC 1300 Kgs 220 V' },
  { maxWeight: 1500, price: 6800, model: 'Kit AC 1500 Kgs 220 V' },
  { maxWeight: 2000, price: 8500, model: 'Kit AC 2000 Kgs 220 V' },
];

export const DEFAULT_INSTALLATION: InstallationInfo = {
  base: 500,
  perM2: 20,
};

export const DEFAULT_GUIDES: GuideInfo[] = [
  { id: '70x30', label: '70x30', pricePerMeter: 45 },
  { id: '90x30', label: '90x30', pricePerMeter: 55 },
  { id: '100x30', label: '100x30', pricePerMeter: 65 },
  { id: '120x30', label: '120x30', pricePerMeter: 80 },
];

export const DEFAULT_SPACER_TUBES: SpacerTubeInfo[] = [
  { id: 'NONE', label: 'Nenhum', pricePerMeter: 0 },
  { id: '40x30', label: '40x30', pricePerMeter: 25 },
  { id: '50x30', label: '50x30', pricePerMeter: 35 },
];

export const DEFAULT_TELESCOPIC_GUIDES: TelescopicGuideInfo[] = [
  { id: 'NONE', label: 'Nenhum', pricePerMeter: 0 },
  { id: '65X60', label: '65X60', pricePerMeter: 70 },
  { id: '95X60', label: '95X60', pricePerMeter: 90 },
];

export const DEFAULT_SHAFTS: ShaftInfo[] = [
  { id: '4.5_2.00', label: '4 1/2" parede 2,00 mm', pricePerMeter: 85 },
  { id: '4.5_2.25', label: '4 1/2" parede 2,25 mm', pricePerMeter: 95 },
  { id: '4.5_2.65', label: '4 1/2" parede 2,65 mm', pricePerMeter: 110 },
  { id: '5.5_2.65', label: '5 1/2" parede 2,65 mm', pricePerMeter: 140 },
  { id: '6.5_2.65', label: '6 1/2" parede 2,65 mm', pricePerMeter: 180 },
  { id: '8.5_3.00', label: '8 1/2" parede 3,00 mm', pricePerMeter: 250 },
];

export const DEFAULT_CONTROL_UNITS: ControlUnitInfo[] = [
  { id: 'NONE', label: 'Nenhuma', price: 0 },
  { id: 'ANALOGICA', label: 'Central Innovare Analógica com 2 controles', price: 250 },
  { id: 'CELULAR', label: 'Central Innovare controle pelo Celular com 2 controles', price: 450 },
];

export const DEFAULT_ACCESSORIES: AccessoryInfo[] = [
  { id: 'NO_BREAK', label: 'No Break 220 AC', price: 1200, calculationType: 'FIXED' },
  { id: 'PVC_ANTI_RUIDO', label: 'PVC Anti-Ruído', price: 15, calculationType: 'PVC_SPECIAL' },
  { id: 'TRAVA_LAMINAS', label: 'Trava Lâminas', price: 10, calculationType: 'SLAT_SPECIAL' },
  { id: 'BORRACHA_ANTI_INSETO', label: 'Borracha Anti Inseto', price: 25, calculationType: 'PER_METER_WIDTH' },
  { id: 'PORTINHOLA', label: 'Portinhola de Acesso 0,60(L)X1,50(A)', price: 850, calculationType: 'FIXED' },
  { id: 'ALCAPAO', label: 'Alçapão de Emergência', price: 450, calculationType: 'FIXED' },
  { id: 'SENSOR_ANTI_ESMAGAMENTO', label: 'Sensor Anti Esmagamento', price: 350, calculationType: 'FIXED' },
  { id: 'ANTI_QUEDAS_404', label: 'Sistema Anti Quedas 404 N', price: 450, calculationType: 'FIXED' },
  { id: 'ANTI_QUEDAS_708', label: 'Sistema Anti Quedas 708 N', price: 650, calculationType: 'FIXED' },
  { id: 'ANTI_QUEDAS_1017', label: 'Sistema Anti Quedas 1017 N', price: 950, calculationType: 'FIXED' },
];

export const DEFAULT_PAINTING_PRICE_PER_M2 = 45;
export const DEFAULT_TAX_PERCENTAGE = 11.5;
