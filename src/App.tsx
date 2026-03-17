/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { 
  Calculator, Ruler, Settings, CheckCircle2, FileText, 
  Send, Info, Upload, Download, X, Database, RotateCcw, FileDown, Share2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { 
  DoorTypeInfo, MotorInfo, InstallationInfo, GuideInfo, SpacerTubeInfo, TelescopicGuideInfo, ShaftInfo, ControlUnitInfo, AccessoryInfo,
  QuoteData, QuoteResult 
} from './types';
import { 
  DEFAULT_DOOR_TYPES, DEFAULT_MOTORS, DEFAULT_INSTALLATION, DEFAULT_GUIDES, DEFAULT_SPACER_TUBES, DEFAULT_TELESCOPIC_GUIDES, DEFAULT_SHAFTS, DEFAULT_CONTROL_UNITS, DEFAULT_ACCESSORIES,
  DEFAULT_PAINTING_PRICE_PER_M2
} from './constants';

export default function App() {
  // State for prices and configurations
  const [doorTypes, setDoorTypes] = useState<DoorTypeInfo[]>(() => {
    const saved = localStorage.getItem('doorTypes');
    if (!saved) return DEFAULT_DOOR_TYPES;
    try {
      const parsed = JSON.parse(saved);
      // Add missing default types to the existing list
      const missing = DEFAULT_DOOR_TYPES.filter(def => !parsed.find((p: any) => p.id === def.id));
      if (missing.length > 0) {
        return [...parsed, ...missing];
      }
      return parsed;
    } catch (e) {
      return DEFAULT_DOOR_TYPES;
    }
  });
  const [motors, setMotors] = useState<MotorInfo[]>(() => {
    const saved = localStorage.getItem('motors');
    return saved ? JSON.parse(saved) : DEFAULT_MOTORS;
  });
  const [installation, setInstallation] = useState<InstallationInfo>(() => {
    const saved = localStorage.getItem('installation');
    return saved ? JSON.parse(saved) : DEFAULT_INSTALLATION;
  });
  const [guides, setGuides] = useState<GuideInfo[]>(() => {
    const saved = localStorage.getItem('guides');
    return saved ? JSON.parse(saved) : DEFAULT_GUIDES;
  });
  const [spacerTubes, setSpacerTubes] = useState<SpacerTubeInfo[]>(() => {
    const saved = localStorage.getItem('spacerTubes');
    return saved ? JSON.parse(saved) : DEFAULT_SPACER_TUBES;
  });
  const [telescopicGuides, setTelescopicGuides] = useState<TelescopicGuideInfo[]>(() => {
    const saved = localStorage.getItem('telescopicGuides');
    return saved ? JSON.parse(saved) : DEFAULT_TELESCOPIC_GUIDES;
  });
  const [shafts, setShafts] = useState<ShaftInfo[]>(() => {
    const saved = localStorage.getItem('shafts');
    return saved ? JSON.parse(saved) : DEFAULT_SHAFTS;
  });
  const [controlUnits, setControlUnits] = useState<ControlUnitInfo[]>(() => {
    const saved = localStorage.getItem('controlUnits');
    return saved ? JSON.parse(saved) : DEFAULT_CONTROL_UNITS;
  });
  const [accessories, setAccessories] = useState<AccessoryInfo[]>(() => {
    const saved = localStorage.getItem('accessories');
    return saved ? JSON.parse(saved) : DEFAULT_ACCESSORIES;
  });
  const [paintingPricePerM2, setPaintingPricePerM2] = useState<number>(() => {
    const saved = localStorage.getItem('paintingPricePerM2');
    return saved ? Number(saved) : DEFAULT_PAINTING_PRICE_PER_M2;
  });

  // State for current quote
  const [data, setData] = useState<QuoteData>({
    width: 0,
    height: 0,
    typeId: doorTypes[0]?.id || '',
    guideId: guides[0]?.id || '',
    spacerTubeId: spacerTubes[0]?.id || 'NONE',
    telescopicGuideId: 'NONE',
    shaftId: shafts[0]?.id || '',
    controlUnitId: 'ANALOGICA',
    selectedAccessoryIds: [],
    motorModel: '',
    includeInstallation: false,
    manualInstallationPrice: 0,
    freightPrice: 0,
    includePainting: false,
    discountPercentage: 0,
    clientName: '',
    deliveryCity: '',
  });

  // UI States
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Persist settings
  useEffect(() => {
    localStorage.setItem('doorTypes', JSON.stringify(doorTypes));
    localStorage.setItem('motors', JSON.stringify(motors));
    localStorage.setItem('installation', JSON.stringify(installation));
    localStorage.setItem('guides', JSON.stringify(guides));
    localStorage.setItem('spacerTubes', JSON.stringify(spacerTubes));
    localStorage.setItem('telescopicGuides', JSON.stringify(telescopicGuides));
    localStorage.setItem('shafts', JSON.stringify(shafts));
    localStorage.setItem('controlUnits', JSON.stringify(controlUnits));
    localStorage.setItem('accessories', JSON.stringify(accessories));
    localStorage.setItem('paintingPricePerM2', String(paintingPricePerM2));
  }, [doorTypes, motors, installation, guides, spacerTubes, telescopicGuides, shafts, controlUnits, accessories, paintingPricePerM2]);

  const result = useMemo<QuoteResult | null>(() => {
    if (data.width <= 0 || data.height <= 0) return null;

    const selectedType = doorTypes.find(t => t.id === data.typeId);
    const selectedGuide = guides.find(g => g.id === data.guideId);
    const selectedSpacer = spacerTubes.find(s => s.id === data.spacerTubeId);
    const selectedTelescopic = telescopicGuides.find(t => t.id === data.telescopicGuideId);
    const selectedShaft = shafts.find(s => s.id === data.shaftId);
    const selectedControlUnit = controlUnits.find(c => c.id === data.controlUnitId);
    if (!selectedType) return null;

    // Cálculo da altura com acréscimo (rolo)
    // Regra: 200-600kg +60cm, >700kg +80cm
    let extraHeight = 0.60;
    let area = data.width * (data.height + extraHeight);
    let weight = area * selectedType.weightPerM2;
    
    // Função para encontrar o motor recomendado com base no peso estimado + margem de segurança
    const findRecommendedMotor = (w: number, width: number, height: number) => {
      const safetyMargin = 1.40; // Margem de segurança de 40%
      const targetWeight = w * safetyMargin;

      return motors.find(m => {
        if (m.maxWeight < targetWeight) return false;
        // Regras mínimas de segurança por dimensão
        if (height > 4.99 && m.maxWeight < 600) return false;
        if (height > 5.99 && m.maxWeight < 700) return false;
        return true;
      }) || motors[motors.length - 1];
    };

    let recommendedMotor = findRecommendedMotor(weight, data.width, data.height);
    
    const findRecommendedGuide = (width: number) => {
      if (width <= 5.80) return '70x30';
      if (width <= 7.50) return '90x30';
      if (width <= 8.50) return '100x30';
      return '120x30';
    };
    const recommendedGuideId = findRecommendedGuide(data.width);

    const findRecommendedShaft = (motorWeight: number) => {
      if (motorWeight <= 300) return '4.5_2.00';
      if (motorWeight <= 400) return '4.5_2.65';
      if (motorWeight <= 600) return '5.5_2.65';
      if (motorWeight <= 700) return '6.5_2.65';
      return '8.5_3.00';
    };

    if (recommendedMotor && recommendedMotor.maxWeight >= 700) {
      extraHeight = 0.80;
      area = data.width * (data.height + extraHeight);
      weight = area * selectedType.weightPerM2;
      recommendedMotor = findRecommendedMotor(weight, data.width, data.height);
    }

    const doorPrice = area * selectedType.pricePerM2;
    
    // Usar motor selecionado pelo usuário ou o recomendado
    const selectedMotor = motors.find(m => m.model === data.motorModel) || recommendedMotor;
    const recommendedShaftId = findRecommendedShaft(selectedMotor?.maxWeight || 0);
    
    const motorPrice = selectedMotor?.price || 0;
    const motorModel = selectedMotor?.model || 'Nenhum';

    // Accessories calculation
    let accessoriesPrice = 0;
    const recommendedAccessoryIds: string[] = [];

    // Anti-fall recommendation
    if (selectedMotor) {
      const capacity = selectedMotor.maxWeight;
      if (capacity <= 600) {
        recommendedAccessoryIds.push('ANTI_QUEDAS_404');
      } else if (capacity >= 700 && capacity <= 1000) {
        recommendedAccessoryIds.push('ANTI_QUEDAS_708');
      } else if (capacity >= 1300) {
        recommendedAccessoryIds.push('ANTI_QUEDAS_1017');
      }
    }

    data.selectedAccessoryIds.forEach(id => {
      const acc = accessories.find(a => a.id === id);
      if (!acc) return;

      switch (acc.calculationType) {
        case 'FIXED':
          accessoriesPrice += acc.price;
          break;
        case 'PER_METER_WIDTH':
          accessoriesPrice += data.width * acc.price;
          break;
        case 'PVC_SPECIAL':
          // 4 * height + 0.8
          accessoriesPrice += (4 * data.height + 0.8) * acc.price;
          break;
        case 'SLAT_SPECIAL':
          // Half the number of slats. Assuming each slat is 8cm (0.08m)
          const heightWithRoll = data.height + extraHeight;
          const numSlats = Math.ceil(heightWithRoll / 0.08);
          accessoriesPrice += (numSlats / 2) * acc.price;
          break;
      }
    });

    let guidePrice = 0;
    if (selectedGuide) {
      guidePrice = data.height * selectedGuide.pricePerMeter;
    }

    let spacerTubePrice = 0;
    if (selectedSpacer) {
      spacerTubePrice = data.height * selectedSpacer.pricePerMeter;
    }

    let telescopicGuidePrice = 0;
    if (selectedTelescopic) {
      telescopicGuidePrice = data.height * selectedTelescopic.pricePerMeter;
    }

    let shaftPrice = 0;
    if (selectedShaft) {
      shaftPrice = data.width * selectedShaft.pricePerMeter;
    }

    let controlUnitPrice = 0;
    if (selectedControlUnit) {
      controlUnitPrice = selectedControlUnit.price;
    }

    let installationPrice = 0;
    if (data.includeInstallation) {
      installationPrice = installation.base + (area * installation.perM2);
    }
    installationPrice += data.manualInstallationPrice;

    let paintingPrice = 0;
    if (data.includePainting) {
      const guideWidthMatch = selectedGuide?.label.match(/^(\d+)/);
      const guideWidth = guideWidthMatch ? parseInt(guideWidthMatch[1]) / 1000 : 0.10;
      const paintingArea = (data.width * data.height) + (2 * data.height * guideWidth) + (data.width * 0.10);
      paintingPrice = paintingArea * paintingPricePerM2;
    }

    const freightPrice = data.freightPrice;

    const subtotal = doorPrice + motorPrice + guidePrice + spacerTubePrice + telescopicGuidePrice + shaftPrice + controlUnitPrice + accessoriesPrice + installationPrice + paintingPrice + freightPrice;
    const discountAmount = (subtotal * data.discountPercentage) / 100;
    const totalPrice = subtotal - discountAmount;

    return {
      area,
      weight,
      doorPrice,
      motorPrice,
      guidePrice,
      spacerTubePrice,
      telescopicGuidePrice,
      shaftPrice,
      controlUnitPrice,
      accessoriesPrice,
      paintingPrice,
      freightPrice,
      installationPrice,
      subtotal,
      discountAmount,
      totalPrice,
      motorModel,
      recommendedMotorModel: recommendedMotor?.model || '',
      recommendedGuideId,
      recommendedShaftId,
      recommendedAccessoryIds,
    };
  }, [data, doorTypes, motors, installation, guides, spacerTubes, telescopicGuides, shafts, controlUnits, accessories]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  const handleWhatsApp = () => {
    if (!result) return;
    const selectedType = doorTypes.find(t => t.id === data.typeId);
    const selectedGuide = guides.find(g => g.id === data.guideId);
    const selectedSpacer = spacerTubes.find(s => s.id === data.spacerTubeId);
    const selectedTelescopic = telescopicGuides.find(t => t.id === data.telescopicGuideId);
    const selectedShaft = shafts.find(s => s.id === data.shaftId);
    const selectedControlUnit = controlUnits.find(c => c.id === data.controlUnitId);
    const typeLabel = selectedType?.label || 'Porta';
    const guideLabel = selectedGuide?.label || 'Nenhuma';
    const spacerLabel = selectedSpacer?.label || 'Nenhum';
    const telescopicLabel = selectedTelescopic?.label || 'Nenhum';
    const shaftLabel = selectedShaft?.label || 'Nenhum';
    const controlUnitLabel = selectedControlUnit?.label || 'Nenhuma';
    const selectedAccs = data.selectedAccessoryIds
      .map(id => accessories.find(a => a.id === id)?.label)
      .filter(Boolean)
      .join(', ');

    const text = `*Orçamento de Porta de Enrolar*%0A%0A` +
      (data.clientName ? `Cliente: ${data.clientName}%0A` : '') +
      (data.deliveryCity ? `Cidade: ${data.deliveryCity}%0A%0A` : '%0A') +
      `Largura: ${data.width}m%0A` +
      `Altura: ${data.height}m%0A` +
      `Lâmina: ${typeLabel}%0A` +
      `Guia: ${guideLabel}%0A` +
      `Tubo Afastamento: ${spacerLabel}%0A` +
      `Guia Telescópica: ${telescopicLabel}%0A` +
      `Eixo Enrolador: ${shaftLabel}%0A` +
      `Central de Comando: ${controlUnitLabel}%0A` +
      (selectedAccs ? `Acessórios: ${selectedAccs}%0A` : '') +
      (result.paintingPrice > 0 ? `Pintura Eletrostática: ${formatCurrency(result.paintingPrice)}%0A` : '') +
      (result.freightPrice > 0 ? `Frete: ${formatCurrency(result.freightPrice)}%0A` : '') +
      (result.installationPrice > 0 ? `Instalação: ${formatCurrency(result.installationPrice)}%0A` : '') +
      (result.discountAmount > 0 ? `Desconto (${data.discountPercentage}%): -${formatCurrency(result.discountAmount)}%0A` : '') +
      `Motor: ${result.motorModel}%0A` +
      `Área Total: ${result.area.toFixed(2)}m²%0A` +
      `*Total: ${formatCurrency(result.totalPrice)}*`;
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: 'binary' });

      // Parse Lâminas
      const wsLaminas = wb.Sheets['Laminas'];
      if (wsLaminas) {
        const data: any[] = XLSX.utils.sheet_to_json(wsLaminas);
        const newTypes: DoorTypeInfo[] = data.map(item => ({
          id: item.ID || item.id || String(Math.random()),
          label: item.Nome || item.label || 'Sem Nome',
          pricePerM2: item.Preco_m2 || item.pricePerM2 || 0,
          weightPerM2: item.Peso_m2 || item.weightPerM2 || 0,
          description: item.Descricao || item.description || ''
        }));
        setDoorTypes(newTypes);
        if (newTypes.length > 0) setData(prev => ({ ...prev, typeId: newTypes[0].id }));
      }

      // Parse Motores
      const wsMotores = wb.Sheets['Motores'];
      if (wsMotores) {
        const data: any[] = XLSX.utils.sheet_to_json(wsMotores);
        const newMotors: MotorInfo[] = data.map(item => ({
          model: item.Modelo || item.model || 'Sem Modelo',
          maxWeight: item.Peso_Max || item.maxWeight || 0,
          price: item.Preco || item.price || 0
        })).sort((a, b) => a.maxWeight - b.maxWeight);
        setMotors(newMotors);
      }

      // Parse Instalação
      const wsInstalacao = wb.Sheets['Instalacao'];
      if (wsInstalacao) {
        const data: any[] = XLSX.utils.sheet_to_json(wsInstalacao);
        if (data.length > 0) {
          setInstallation({
            base: data[0].Base || data[0].base || 0,
            perM2: data[0].Por_m2 || data[0].perM2 || 0
          });
        }
      }

      // Parse Guias
      const wsGuias = wb.Sheets['Guias'];
      if (wsGuias) {
        const data: any[] = XLSX.utils.sheet_to_json(wsGuias);
        const newGuides: GuideInfo[] = data.map(item => ({
          id: item.ID || item.id || String(Math.random()),
          label: item.Nome || item.label || 'Sem Nome',
          pricePerMeter: item.Preco_m || item.pricePerMeter || 0
        }));
        setGuides(newGuides);
        if (newGuides.length > 0) setData(prev => ({ ...prev, guideId: newGuides[0].id }));
      }

      // Parse Tubos Afastamento
      const wsTubos = wb.Sheets['Tubos'];
      if (wsTubos) {
        const data: any[] = XLSX.utils.sheet_to_json(wsTubos);
        const newTubes: SpacerTubeInfo[] = data.map(item => ({
          id: item.ID || item.id || String(Math.random()),
          label: item.Nome || item.label || 'Sem Nome',
          pricePerMeter: item.Preco_m || item.pricePerMeter || 0
        }));
        setSpacerTubes(newTubes);
        if (newTubes.length > 0) setData(prev => ({ ...prev, spacerTubeId: newTubes[0].id }));
      }

      // Parse Guias Telescópicas
      const wsTelescopicas = wb.Sheets['GuiasTelescopicas'];
      if (wsTelescopicas) {
        const data: any[] = XLSX.utils.sheet_to_json(wsTelescopicas);
        const newTelescopicas: TelescopicGuideInfo[] = data.map(item => ({
          id: item.ID || item.id || String(Math.random()),
          label: item.Nome || item.label || 'Sem Nome',
          pricePerMeter: item.Preco_m || item.pricePerMeter || 0
        }));
        setTelescopicGuides(newTelescopicas);
        if (newTelescopicas.length > 0) setData(prev => ({ ...prev, telescopicGuideId: newTelescopicas[0].id }));
      }

      // Parse Eixos
      const wsEixos = wb.Sheets['Eixos'];
      if (wsEixos) {
        const data: any[] = XLSX.utils.sheet_to_json(wsEixos);
        const newShafts: ShaftInfo[] = data.map(item => ({
          id: item.ID || item.id || String(Math.random()),
          label: item.Nome || item.label || 'Sem Nome',
          pricePerMeter: item.Preco_m || item.pricePerMeter || 0
        }));
        setShafts(newShafts);
        if (newShafts.length > 0) setData(prev => ({ ...prev, shaftId: newShafts[0].id }));
      }

      // Parse Centrais
      const wsCentrais = wb.Sheets['Centrais'];
      if (wsCentrais) {
        const data: any[] = XLSX.utils.sheet_to_json(wsCentrais);
        const newCentrais: ControlUnitInfo[] = data.map(item => ({
          id: item.ID || item.id || String(Math.random()),
          label: item.Nome || item.label || 'Sem Nome',
          price: item.Preco || item.price || 0
        }));
        setControlUnits(newCentrais);
        if (newCentrais.length > 0) setData(prev => ({ ...prev, controlUnitId: newCentrais[0].id }));
      }

      // Parse Acessorios
      const wsAcessorios = wb.Sheets['Acessorios'];
      if (wsAcessorios) {
        const data: any[] = XLSX.utils.sheet_to_json(wsAcessorios);
        const newAccessories: AccessoryInfo[] = data.map(item => ({
          id: item.ID || item.id || String(Math.random()),
          label: item.Nome || item.label || 'Sem Nome',
          price: item.Preco || item.price || 0,
          calculationType: item.Tipo_Calculo || item.calculationType || 'FIXED'
        }));
        setAccessories(newAccessories);
      }

      alert('Dados importados com sucesso!');
    };
    reader.readAsBinaryString(file);
  };

  const exportQuoteToExcel = () => {
    if (!result) return;

    const wb = XLSX.utils.book_new();
    
    const selectedType = doorTypes.find(t => t.id === data.typeId);
    const selectedGuide = guides.find(g => g.id === data.guideId);
    const selectedSpacer = spacerTubes.find(s => s.id === data.spacerTubeId);
    const selectedTelescopic = telescopicGuides.find(t => t.id === data.telescopicGuideId);
    const selectedShaft = shafts.find(s => s.id === data.shaftId);
    const selectedControlUnit = controlUnits.find(c => c.id === data.controlUnitId);

    const quoteDetails = [
      { Item: 'Cliente', Detalhe: data.clientName || 'Não Informado', 'Preço Unitário': '-', 'Preço Total': '-' },
      { Item: 'Cidade', Detalhe: data.deliveryCity || 'Não Informado', 'Preço Unitário': '-', 'Preço Total': '-' },
      { Item: 'Largura', Detalhe: `${data.width} m`, 'Preço Unitário': '-', 'Preço Total': '-' },
      { Item: 'Altura', Detalhe: `${data.height} m`, 'Preço Unitário': '-', 'Preço Total': '-' },
      { Item: 'Área Total (c/ Rolo)', Detalhe: `${result.area.toFixed(2)} m²`, 'Preço Unitário': '-', 'Preço Total': '-' },
      { Item: 'Peso Estimado', Detalhe: `${result.weight.toFixed(2)} kg`, 'Preço Unitário': '-', 'Preço Total': '-' },
      { Item: '', Detalhe: '', 'Preço Unitário': '', 'Preço Total': '' },
      { 
        Item: 'Lâminas', 
        Detalhe: selectedType?.label || '', 
        'Preço Unitário': `${formatCurrency(selectedType?.pricePerM2 || 0)}/m²`, 
        'Preço Total': formatCurrency(result.doorPrice) 
      },
      { 
        Item: 'Guias', 
        Detalhe: selectedGuide?.label || '', 
        'Preço Unitário': `${formatCurrency(selectedGuide?.pricePerMeter || 0)}/m`, 
        'Preço Total': formatCurrency(result.guidePrice) 
      },
      { 
        Item: 'Tubo de Afastamento', 
        Detalhe: selectedSpacer?.label || '', 
        'Preço Unitário': `${formatCurrency(selectedSpacer?.pricePerMeter || 0)}/m`, 
        'Preço Total': formatCurrency(result.spacerTubePrice) 
      },
      { 
        Item: 'Guia Telescópica', 
        Detalhe: selectedTelescopic?.label || '', 
        'Preço Unitário': `${formatCurrency(selectedTelescopic?.pricePerMeter || 0)}/m`, 
        'Preço Total': formatCurrency(result.telescopicGuidePrice) 
      },
      { 
        Item: 'Eixo Enrolador', 
        Detalhe: selectedShaft?.label || '', 
        'Preço Unitário': `${formatCurrency(selectedShaft?.pricePerMeter || 0)}/m`, 
        'Preço Total': formatCurrency(result.shaftPrice) 
      },
      { 
        Item: 'Central de Comando', 
        Detalhe: selectedControlUnit?.label || '', 
        'Preço Unitário': formatCurrency(selectedControlUnit?.price || 0), 
        'Preço Total': formatCurrency(result.controlUnitPrice) 
      },
      { 
        Item: 'Acessórios', 
        Detalhe: data.selectedAccessoryIds.map(id => accessories.find(a => a.id === id)?.label).join(', '), 
        'Preço Unitário': '-', 
        'Preço Total': formatCurrency(result.accessoriesPrice) 
      },
      { 
        Item: 'Motorização', 
        Detalhe: result.motorModel, 
        'Preço Unitário': formatCurrency(result.motorPrice), 
        'Preço Total': formatCurrency(result.motorPrice) 
      },
      { 
        Item: 'Pintura Eletrostática', 
        Detalhe: data.includePainting ? 'Incluso' : 'Não Incluso', 
        'Preço Unitário': '-', 
        'Preço Total': formatCurrency(result.paintingPrice) 
      },
      { 
        Item: 'Frete', 
        Detalhe: result.freightPrice > 0 ? 'Cobrado' : 'Não Incluso', 
        'Preço Unitário': '-', 
        'Preço Total': formatCurrency(result.freightPrice) 
      },
      { 
        Item: 'Mão de Obra', 
        Detalhe: data.includeInstallation || data.manualInstallationPrice > 0 ? 'Incluso' : 'Não Incluso', 
        'Preço Unitário': '-', 
        'Preço Total': formatCurrency(result.installationPrice) 
      },
      { 
        Item: 'Desconto', 
        Detalhe: data.discountPercentage > 0 ? `${data.discountPercentage}%` : 'Não Aplicado', 
        'Preço Unitário': '-', 
        'Preço Total': data.discountPercentage > 0 ? `-${formatCurrency(result.discountAmount)}` : 'R$ 0,00' 
      },
      { Item: '', Detalhe: '', 'Preço Unitário': '', 'Preço Total': '' },
      { Item: 'VALOR TOTAL', Detalhe: '', 'Preço Unitário': '', 'Preço Total': formatCurrency(result.totalPrice) },
    ];

    const ws = XLSX.utils.json_to_sheet(quoteDetails);
    XLSX.utils.book_append_sheet(wb, ws, 'Orcamento');

    XLSX.writeFile(wb, `Orcamento_Porta_${data.width}x${data.height}.xlsx`);
  };

  const generatePDF = () => {
    if (!result) return;

    const doc = new jsPDF();
    const selectedType = doorTypes.find(t => t.id === data.typeId);
    const selectedGuide = guides.find(g => g.id === data.guideId);
    const selectedSpacer = spacerTubes.find(s => s.id === data.spacerTubeId);
    const selectedTelescopic = telescopicGuides.find(t => t.id === data.telescopicGuideId);
    const selectedShaft = shafts.find(s => s.id === data.shaftId);
    const selectedControlUnit = controlUnits.find(c => c.id === data.controlUnitId);

    // Header with Logo
    // Note: In a real app, we'd use a base64 string or a local image path
    const logoUrl = '/logo.png'; 
    
    // Add Logo (Placeholder for now, assuming user will provide /logo.png)
    try {
      // If we had the base64, we'd use it here. 
      // For now, let's add a stylized header if image fails
      doc.setFillColor(40, 40, 40);
      doc.rect(0, 0, 210, 40, 'F');
      
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(24);
      doc.setFont('helvetica', 'bold');
      doc.text('DOMANI', 14, 22);
      
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text('PORTAS AUTOMÁTICAS', 14, 30);
    } catch (e) {
      console.error('Error adding logo:', e);
    }

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.text('ORÇAMENTO', 196, 25, { align: 'right' });

    // Client Info
    doc.setTextColor(0);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('DADOS DO CLIENTE:', 14, 50);
    doc.setFont('helvetica', 'normal');
    doc.text(`Cliente: ${data.clientName || 'Não informado'}`, 14, 56);
    doc.text(`Cidade: ${data.deliveryCity || 'Não informada'}`, 14, 62);
    doc.text(`Data: ${new Date().toLocaleDateString('pt-BR')}`, 196, 56, { align: 'right' });

    // Dimensions
    doc.setFont('helvetica', 'bold');
    doc.text('ESPECIFICAÇÕES TÉCNICAS:', 14, 75);
    
    autoTable(doc, {
      startY: 80,
      head: [['Item', 'Detalhe']],
      body: [
        ['Largura', `${data.width} m`],
        ['Altura', `${data.height} m`],
        ['Área Total (c/ Rolo)', `${result.area.toFixed(2)} m²`],
        ['Peso Estimado', `${result.weight.toFixed(2)} kg`],
      ],
      theme: 'striped',
      headStyles: { fillColor: [60, 60, 60] },
    });

    // Detailed Items
    doc.setFont('helvetica', 'bold');
    doc.text('DETALHAMENTO DOS ITENS:', 14, (doc as any).lastAutoTable.finalY + 10);

    const tableBody = [
      ['Lâminas', selectedType?.label || '', `${formatCurrency(selectedType?.pricePerM2 || 0)}/m²`, formatCurrency(result.doorPrice)],
      ['Guias', selectedGuide?.label || '', `${formatCurrency(selectedGuide?.pricePerMeter || 0)}/m`, formatCurrency(result.guidePrice)],
      ['Tubo Afastamento', selectedSpacer?.label || '', `${formatCurrency(selectedSpacer?.pricePerMeter || 0)}/m`, formatCurrency(result.spacerTubePrice)],
      ['Guia Telescópica', selectedTelescopic?.label || '', `${formatCurrency(selectedTelescopic?.pricePerMeter || 0)}/m`, formatCurrency(result.telescopicGuidePrice)],
      ['Eixo Enrolador', selectedShaft?.label || '', `${formatCurrency(selectedShaft?.pricePerMeter || 0)}/m`, formatCurrency(result.shaftPrice)],
      ['Central Comando', selectedControlUnit?.label || '', formatCurrency(selectedControlUnit?.price || 0), formatCurrency(result.controlUnitPrice)],
      ['Motorização', result.motorModel, formatCurrency(result.motorPrice), formatCurrency(result.motorPrice)],
      ['Pintura', data.includePainting ? 'Incluso' : 'Não Incluso', '-', formatCurrency(result.paintingPrice)],
      ['Frete', result.freightPrice > 0 ? 'Cobrado' : 'Não Incluso', '-', formatCurrency(result.freightPrice)],
      ['Mão de Obra', data.includeInstallation || data.manualInstallationPrice > 0 ? 'Incluso' : 'Não Incluso', '-', formatCurrency(result.installationPrice)],
    ];

    // Add accessories as separate rows if needed or concatenated
    const accNames = data.selectedAccessoryIds.map(id => accessories.find(a => a.id === id)?.label).join(', ');
    if (accNames) {
      tableBody.push(['Acessórios', accNames, '-', formatCurrency(result.accessoriesPrice)]);
    }

    if (data.discountPercentage > 0) {
      tableBody.push(['Desconto', `${data.discountPercentage}%`, '-', `-${formatCurrency(result.discountAmount)}`]);
    }

    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 15,
      head: [['Item', 'Detalhe', 'V. Unitário', 'V. Total']],
      body: tableBody,
      theme: 'grid',
      headStyles: { fillColor: [40, 40, 40] },
      columnStyles: {
        3: { halign: 'right', fontStyle: 'bold' }
      }
    });

    // Total
    const finalY = (doc as any).lastAutoTable.finalY;
    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.setFont('helvetica', 'bold');
    doc.text(`VALOR TOTAL: ${formatCurrency(result.totalPrice)}`, 196, finalY + 15, { align: 'right' });

    doc.save(`Orcamento_Porta_${data.width}x${data.height}.pdf`);
  };

  const sharePDFViaWhatsApp = async () => {
    if (!result) return;

    const doc = new jsPDF();
    const selectedType = doorTypes.find(t => t.id === data.typeId);
    const selectedGuide = guides.find(g => g.id === data.guideId);
    const selectedSpacer = spacerTubes.find(s => s.id === data.spacerTubeId);
    const selectedTelescopic = telescopicGuides.find(t => t.id === data.telescopicGuideId);
    const selectedShaft = shafts.find(s => s.id === data.shaftId);
    const selectedControlUnit = controlUnits.find(c => c.id === data.controlUnitId);

    // Header with Logo
    try {
      doc.setFillColor(40, 40, 40);
      doc.rect(0, 0, 210, 40, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(24);
      doc.setFont('helvetica', 'bold');
      doc.text('DOMANI', 14, 22);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text('PORTAS AUTOMÁTICAS', 14, 30);
    } catch (e) {
      console.error('Error adding header:', e);
    }

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.text('ORÇAMENTO', 196, 25, { align: 'right' });

    doc.setTextColor(0);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('DADOS DO CLIENTE:', 14, 50);
    doc.setFont('helvetica', 'normal');
    doc.text(`Cliente: ${data.clientName || 'Não informado'}`, 14, 56);
    doc.text(`Cidade: ${data.deliveryCity || 'Não informada'}`, 14, 62);
    doc.text(`Data: ${new Date().toLocaleDateString('pt-BR')}`, 196, 56, { align: 'right' });

    doc.setFont('helvetica', 'bold');
    doc.text('ESPECIFICAÇÕES TÉCNICAS:', 14, 75);
    
    autoTable(doc, {
      startY: 80,
      head: [['Item', 'Detalhe']],
      body: [
        ['Largura', `${data.width} m`],
        ['Altura', `${data.height} m`],
        ['Área Total (c/ Rolo)', `${result.area.toFixed(2)} m²`],
        ['Peso Estimado', `${result.weight.toFixed(2)} kg`],
      ],
      theme: 'striped',
      headStyles: { fillColor: [60, 60, 60] },
    });

    doc.setFont('helvetica', 'bold');
    doc.text('DETALHAMENTO DOS ITENS:', 14, (doc as any).lastAutoTable.finalY + 10);

    const tableBody = [
      ['Lâminas', selectedType?.label || '', `${formatCurrency(selectedType?.pricePerM2 || 0)}/m²`, formatCurrency(result.doorPrice)],
      ['Guias', selectedGuide?.label || '', `${formatCurrency(selectedGuide?.pricePerMeter || 0)}/m`, formatCurrency(result.guidePrice)],
      ['Tubo Afastamento', selectedSpacer?.label || '', `${formatCurrency(selectedSpacer?.pricePerMeter || 0)}/m`, formatCurrency(result.spacerTubePrice)],
      ['Guia Telescópica', selectedTelescopic?.label || '', `${formatCurrency(selectedTelescopic?.pricePerMeter || 0)}/m`, formatCurrency(result.telescopicGuidePrice)],
      ['Eixo Enrolador', selectedShaft?.label || '', `${formatCurrency(selectedShaft?.pricePerMeter || 0)}/m`, formatCurrency(result.shaftPrice)],
      ['Central Comando', selectedControlUnit?.label || '', formatCurrency(selectedControlUnit?.price || 0), formatCurrency(result.controlUnitPrice)],
      ['Motorização', result.motorModel, formatCurrency(result.motorPrice), formatCurrency(result.motorPrice)],
      ['Pintura', data.includePainting ? 'Incluso' : 'Não Incluso', '-', formatCurrency(result.paintingPrice)],
      ['Frete', result.freightPrice > 0 ? 'Cobrado' : 'Não Incluso', '-', formatCurrency(result.freightPrice)],
      ['Mão de Obra', data.includeInstallation || data.manualInstallationPrice > 0 ? 'Incluso' : 'Não Incluso', '-', formatCurrency(result.installationPrice)],
    ];

    const accNames = data.selectedAccessoryIds.map(id => accessories.find(a => a.id === id)?.label).join(', ');
    if (accNames) {
      tableBody.push(['Acessórios', accNames, '-', formatCurrency(result.accessoriesPrice)]);
    }

    if (data.discountPercentage > 0) {
      tableBody.push(['Desconto', `${data.discountPercentage}%`, '-', `-${formatCurrency(result.discountAmount)}`]);
    }

    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 15,
      head: [['Item', 'Detalhe', 'V. Unitário', 'V. Total']],
      body: tableBody,
      theme: 'grid',
      headStyles: { fillColor: [40, 40, 40] },
      columnStyles: {
        3: { halign: 'right', fontStyle: 'bold' }
      }
    });

    const finalY = (doc as any).lastAutoTable.finalY;
    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.setFont('helvetica', 'bold');
    doc.text(`VALOR TOTAL: ${formatCurrency(result.totalPrice)}`, 196, finalY + 15, { align: 'right' });

    const pdfBlob = doc.output('blob');
    const fileName = `Orcamento_Domani_${data.clientName || 'Cliente'}.pdf`;
    const file = new File([pdfBlob], fileName, { type: 'application/pdf' });

    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: 'Orçamento Domani',
          text: `Segue o orçamento solicitado para ${data.clientName || 'você'}.`,
        });
      } catch (error) {
        console.error('Error sharing PDF:', error);
        // Fallback to text + download
        generatePDF();
        handleWhatsApp();
      }
    } else {
      // Fallback for browsers that don't support file sharing
      generatePDF();
      const text = `*Orçamento de Porta de Enrolar*%0A%0A` +
        (data.clientName ? `Cliente: ${data.clientName}%0A` : '') +
        `O PDF do orçamento foi gerado e baixado. Por favor, anexe-o a esta conversa.%0A%0A` +
        `Valor Total: ${formatCurrency(result.totalPrice)}`;
      window.open(`https://wa.me/?text=${text}`, '_blank');
    }
  };

  const resetToDefaults = () => {
    if (confirm('Deseja restaurar todos os valores para o padrão de fábrica? Isso apagará suas personalizações.')) {
      setDoorTypes(DEFAULT_DOOR_TYPES);
      setMotors(DEFAULT_MOTORS);
      setInstallation(DEFAULT_INSTALLATION);
      setGuides(DEFAULT_GUIDES);
      setSpacerTubes(DEFAULT_SPACER_TUBES);
      setTelescopicGuides(DEFAULT_TELESCOPIC_GUIDES);
      setShafts(DEFAULT_SHAFTS);
      setControlUnits(DEFAULT_CONTROL_UNITS);
      setAccessories(DEFAULT_ACCESSORIES);
      setData(prev => ({
        ...prev,
        typeId: DEFAULT_DOOR_TYPES[0].id,
        guideId: DEFAULT_GUIDES[0].id,
        spacerTubeId: 'NONE',
        telescopicGuideId: 'NONE',
        shaftId: DEFAULT_SHAFTS[0].id,
        controlUnitId: 'ANALOGICA',
        selectedAccessoryIds: [],
        motorModel: '',
        manualInstallationPrice: 0,
        freightPrice: 0,
        includePainting: false,
        discountPercentage: 0,
        clientName: '',
        deliveryCity: '',
      }));
      alert('Configurações restauradas!');
    }
  };

  const downloadTemplate = () => {
    const wb = XLSX.utils.book_new();
    
    const wsLaminas = XLSX.utils.json_to_sheet(doorTypes.map(t => ({
      ID: t.id,
      Nome: t.label,
      Preco_m2: t.pricePerM2,
      Peso_m2: t.weightPerM2,
      Descricao: t.description
    })));
    XLSX.utils.book_append_sheet(wb, wsLaminas, 'Laminas');

    const wsMotores = XLSX.utils.json_to_sheet(motors.map(m => ({
      Modelo: m.model,
      Peso_Max: m.maxWeight,
      Preco: m.price
    })));
    XLSX.utils.book_append_sheet(wb, wsMotores, 'Motores');

    const wsInstalacao = XLSX.utils.json_to_sheet([{
      Base: installation.base,
      Por_m2: installation.perM2
    }]);
    XLSX.utils.book_append_sheet(wb, wsInstalacao, 'Instalacao');

    const wsGuias = XLSX.utils.json_to_sheet(guides.map(g => ({
      ID: g.id,
      Nome: g.label,
      Preco_m: g.pricePerMeter
    })));
    XLSX.utils.book_append_sheet(wb, wsGuias, 'Guias');

    const wsTubos = XLSX.utils.json_to_sheet(spacerTubes.map(s => ({
      ID: s.id,
      Nome: s.label,
      Preco_m: s.pricePerMeter
    })));
    XLSX.utils.book_append_sheet(wb, wsTubos, 'Tubos');

    const wsTelescopicas = XLSX.utils.json_to_sheet(telescopicGuides.map(t => ({
      ID: t.id,
      Nome: t.label,
      Preco_m: t.pricePerMeter
    })));
    XLSX.utils.book_append_sheet(wb, wsTelescopicas, 'GuiasTelescopicas');

    const wsEixos = XLSX.utils.json_to_sheet(shafts.map(s => ({
      ID: s.id,
      Nome: s.label,
      Preco_m: s.pricePerMeter
    })));
    XLSX.utils.book_append_sheet(wb, wsEixos, 'Eixos');

    const wsCentrais = XLSX.utils.json_to_sheet(controlUnits.map(c => ({
      ID: c.id,
      Nome: c.label,
      Preco: c.price
    })));
    XLSX.utils.book_append_sheet(wb, wsCentrais, 'Centrais');

    const wsAcessorios = XLSX.utils.json_to_sheet(accessories.map(a => ({
      ID: a.id,
      Nome: a.label,
      Preco: a.price,
      Tipo_Calculo: a.calculationType
    })));
    XLSX.utils.book_append_sheet(wb, wsAcessorios, 'Acessorios');

    XLSX.writeFile(wb, 'Template_OrcaPorta.xlsx');
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 font-sans selection:bg-emerald-100">
      {/* Header */}
      <header className="bg-white border-b border-zinc-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-zinc-900 rounded-lg flex items-center justify-center">
              <Calculator className="w-5 h-5 text-white" />
            </div>
            <h1 className="font-bold text-xl tracking-tight">OrçaPorta</h1>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSettingsOpen(true)}
              className="p-2 hover:bg-zinc-100 rounded-full transition-colors text-zinc-500 hover:text-zinc-900"
              title="Configurações de Preços"
            >
              <Database className="w-5 h-5" />
            </button>
            <div className="hidden sm:block text-xs font-medium text-zinc-400 uppercase tracking-widest">
              Calculadora Profissional
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 md:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Form Section */}
          <div className="lg:col-span-7 space-y-6">
            <section className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-6 md:p-8">
              <div className="flex items-center gap-2 mb-6">
                <FileText className="w-5 h-5 text-zinc-400" />
                <h2 className="font-semibold text-lg">Informações do Cliente</h2>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-500 uppercase tracking-wider">Nome do Cliente</label>
                  <input 
                    type="text" 
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none transition-all text-lg font-medium"
                    placeholder="Ex: João Silva"
                    value={data.clientName}
                    onChange={(e) => setData({ ...data, clientName: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-500 uppercase tracking-wider">Cidade de Entrega</label>
                  <input 
                    type="text" 
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none transition-all text-lg font-medium"
                    placeholder="Ex: São Paulo - SP"
                    value={data.deliveryCity}
                    onChange={(e) => setData({ ...data, deliveryCity: e.target.value })}
                  />
                </div>
              </div>
            </section>

            <section className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-6 md:p-8">
              <div className="flex items-center gap-2 mb-6">
                <Ruler className="w-5 h-5 text-zinc-400" />
                <h2 className="font-semibold text-lg">Dimensões do Vão</h2>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-500 uppercase tracking-wider">Largura (m)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none transition-all text-lg font-medium"
                    placeholder="0,00"
                    value={data.width || ''}
                    onChange={(e) => setData({ ...data, width: parseFloat(e.target.value) || 0 })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-zinc-500 uppercase tracking-wider">Altura (m)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-zinc-900 focus:border-transparent outline-none transition-all text-lg font-medium"
                    placeholder="0,00"
                    value={data.height || ''}
                    onChange={(e) => setData({ ...data, height: parseFloat(e.target.value) || 0 })}
                  />
                </div>
              </div>
            </section>

            <section className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-6 md:p-8">
              <div className="flex items-center gap-2 mb-6">
                <Settings className="w-5 h-5 text-zinc-400" />
                <h2 className="font-semibold text-lg">Configurações da Porta</h2>
              </div>

              <div className="space-y-6">
                <div className="space-y-3">
                  <label className="text-sm font-medium text-zinc-500 uppercase tracking-wider">Tipo de Lâmina</label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {doorTypes.map((type) => (
                      <button
                        key={type.id}
                        onClick={() => setData({ ...data, typeId: type.id })}
                        className={`p-4 rounded-xl border text-left transition-all ${
                          data.typeId === type.id 
                            ? 'border-zinc-900 bg-zinc-900 text-white shadow-md' 
                            : 'border-zinc-200 bg-white hover:border-zinc-300'
                        }`}
                      >
                        <div className="font-bold">{type.label}</div>
                        <div className={`text-xs mt-1 ${data.typeId === type.id ? 'text-zinc-400' : 'text-zinc-500'}`}>
                          {type.description}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-medium text-zinc-500 uppercase tracking-wider">Guias Laterais</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {guides.map((guide) => (
                      <button
                        key={guide.id}
                        onClick={() => setData({ ...data, guideId: guide.id })}
                        className={`p-3 rounded-xl border text-center transition-all relative ${
                          data.guideId === guide.id 
                            ? 'border-zinc-900 bg-zinc-900 text-white shadow-md' 
                            : 'border-zinc-200 bg-white hover:border-zinc-300'
                        }`}
                      >
                        <div className="font-bold text-sm">{guide.label}</div>
                        {result?.recommendedGuideId === guide.id && (
                          <span className={`absolute -top-2 -right-1 text-[8px] px-1.5 py-0.5 rounded-full font-bold uppercase tracking-tighter ${
                            data.guideId === guide.id
                              ? 'bg-emerald-500 text-white'
                              : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                          }`}>
                            Rec.
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-medium text-zinc-500 uppercase tracking-wider">Tubo de Afastamento</label>
                  <div className="grid grid-cols-3 gap-3">
                    {spacerTubes.map((tube) => (
                      <button
                        key={tube.id}
                        onClick={() => setData({ ...data, spacerTubeId: tube.id })}
                        className={`p-3 rounded-xl border text-center transition-all ${
                          data.spacerTubeId === tube.id 
                            ? 'border-zinc-900 bg-zinc-900 text-white shadow-md' 
                            : 'border-zinc-200 bg-white hover:border-zinc-300'
                        }`}
                      >
                        <div className="font-bold text-sm">{tube.label}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-medium text-zinc-500 uppercase tracking-wider">Guia Telescópica</label>
                  <div className="grid grid-cols-3 gap-3">
                    {telescopicGuides.map((guide) => (
                      <button
                        key={guide.id}
                        onClick={() => setData({ ...data, telescopicGuideId: guide.id })}
                        className={`p-3 rounded-xl border text-center transition-all ${
                          data.telescopicGuideId === guide.id 
                            ? 'border-zinc-900 bg-zinc-900 text-white shadow-md' 
                            : 'border-zinc-200 bg-white hover:border-zinc-300'
                        }`}
                      >
                        <div className="font-bold text-sm">{guide.label}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-medium text-zinc-500 uppercase tracking-wider">Eixo Enrolador</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {shafts.map((shaft) => (
                      <button
                        key={shaft.id}
                        onClick={() => setData({ ...data, shaftId: shaft.id })}
                        className={`p-3 rounded-xl border text-left transition-all relative ${
                          data.shaftId === shaft.id 
                            ? 'border-zinc-900 bg-zinc-900 text-white shadow-md' 
                            : 'border-zinc-200 bg-white hover:border-zinc-300'
                        }`}
                      >
                        <div className="font-bold text-sm">{shaft.label}</div>
                        {result?.recommendedShaftId === shaft.id && (
                          <span className={`absolute top-2 right-2 text-[8px] px-1.5 py-0.5 rounded-full font-bold uppercase tracking-tighter ${
                            data.shaftId === shaft.id
                              ? 'bg-emerald-500 text-white'
                              : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                          }`}>
                            Rec.
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-medium text-zinc-500 uppercase tracking-wider">Central de Comando</label>
                  <div className="grid grid-cols-1 gap-3">
                    {controlUnits.map((unit) => (
                      <button
                        key={unit.id}
                        onClick={() => setData({ ...data, controlUnitId: unit.id })}
                        className={`p-3 rounded-xl border text-left transition-all ${
                          data.controlUnitId === unit.id 
                            ? 'border-zinc-900 bg-zinc-900 text-white shadow-md' 
                            : 'border-zinc-200 bg-white hover:border-zinc-300'
                        }`}
                      >
                        <div className="flex justify-between items-center">
                          <div className="font-bold text-sm">{unit.label}</div>
                          {unit.price > 0 && (
                            <div className={`text-xs font-bold ${data.controlUnitId === unit.id ? 'text-emerald-400' : 'text-emerald-600'}`}>
                              +{formatCurrency(unit.price)}
                            </div>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-medium text-zinc-500 uppercase tracking-wider">Acessórios Opcionais</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {accessories.map((acc) => {
                      const isSelected = data.selectedAccessoryIds.includes(acc.id);
                      const isRecommended = result?.recommendedAccessoryIds.includes(acc.id);
                      
                      return (
                        <button
                          key={acc.id}
                          onClick={() => {
                            const newIds = isSelected
                              ? data.selectedAccessoryIds.filter(id => id !== acc.id)
                              : [...data.selectedAccessoryIds, acc.id];
                            setData({ ...data, selectedAccessoryIds: newIds });
                          }}
                          className={`p-3 rounded-xl border text-left transition-all relative ${
                            isSelected 
                              ? 'border-zinc-900 bg-zinc-900 text-white shadow-md' 
                              : 'border-zinc-200 bg-white hover:border-zinc-300'
                          }`}
                        >
                          <div className="flex justify-between items-start pr-8">
                            <div className="font-bold text-sm">{acc.label}</div>
                          </div>
                          {isRecommended && (
                            <span className={`absolute top-2 right-2 text-[8px] px-1.5 py-0.5 rounded-full font-bold uppercase tracking-tighter ${
                              isSelected
                                ? 'bg-emerald-500 text-white'
                                : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                            }`}>
                              Rec.
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-sm font-medium text-zinc-500 uppercase tracking-wider">Kit de Motor Automático</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {motors.map((motor) => (
                      <button
                        key={motor.model}
                        onClick={() => setData({ ...data, motorModel: motor.model })}
                        className={`p-3 rounded-xl border text-left transition-all relative ${
                          (data.motorModel === motor.model || (!data.motorModel && result?.recommendedMotorModel === motor.model))
                            ? 'border-zinc-900 bg-zinc-900 text-white shadow-md' 
                            : 'border-zinc-200 bg-white hover:border-zinc-300'
                        }`}
                      >
                        <div className="flex justify-between items-center">
                          <div className="font-bold text-sm">{motor.model}</div>
                          {result?.recommendedMotorModel === motor.model && (
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-tighter ${
                              (data.motorModel === motor.model || (!data.motorModel && result?.recommendedMotorModel === motor.model))
                                ? 'bg-emerald-500 text-white'
                                : 'bg-emerald-100 text-emerald-700'
                            }`}>
                              Recomendado
                            </span>
                          )}
                        </div>
                        <div className={`text-[10px] mt-1 ${
                          (data.motorModel === motor.model || (!data.motorModel && result?.recommendedMotorModel === motor.model))
                            ? 'text-zinc-400'
                            : 'text-zinc-500'
                        }`}>
                          Capacidade: {motor.maxWeight} kg
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-6 pt-4 border-t border-zinc-100">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <label className="text-sm font-medium text-zinc-500 uppercase tracking-wider">Instalação</label>
                      <div className="flex flex-col gap-3">
                        <label className="flex items-center gap-3 cursor-pointer group">
                          <div className="relative">
                            <input 
                              type="checkbox" 
                              className="sr-only" 
                              checked={data.includeInstallation}
                              onChange={(e) => setData({ ...data, includeInstallation: e.target.checked })}
                            />
                            <div className={`w-10 h-5 rounded-full transition-colors ${data.includeInstallation ? 'bg-emerald-500' : 'bg-zinc-200'}`} />
                            <div className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${data.includeInstallation ? 'translate-x-5' : ''}`} />
                          </div>
                          <span className="text-xs font-medium text-zinc-700">Cálculo Automático</span>
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 text-xs">R$</span>
                          <input
                            type="number"
                            value={data.manualInstallationPrice || ''}
                            onChange={(e) => setData({ ...data, manualInstallationPrice: Number(e.target.value) })}
                            placeholder="Valor Manual"
                            className="w-full pl-8 pr-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-zinc-900 focus:border-transparent transition-all"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <label className="text-sm font-medium text-zinc-500 uppercase tracking-wider">Frete</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 text-xs">R$</span>
                        <input
                          type="number"
                          value={data.freightPrice || ''}
                          onChange={(e) => setData({ ...data, freightPrice: Number(e.target.value) })}
                          placeholder="Valor do Frete"
                          className="w-full pl-8 pr-4 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-zinc-900 focus:border-transparent transition-all"
                        />
                      </div>
                    </div>
                    <div className="space-y-3">
                      <label className="text-sm font-medium text-zinc-500 uppercase tracking-wider">Desconto (%)</label>
                      <div className="relative">
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 text-xs">%</span>
                        <input
                          type="number"
                          value={data.discountPercentage || ''}
                          onChange={(e) => setData({ ...data, discountPercentage: Math.min(100, Math.max(0, Number(e.target.value))) })}
                          placeholder="0"
                          className="w-full pl-4 pr-8 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-zinc-900 focus:border-transparent transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label className="text-sm font-medium text-zinc-500 uppercase tracking-wider">Pintura Eletrostática</label>
                    <label className="flex items-center gap-3 cursor-pointer group">
                      <div className="relative">
                        <input 
                          type="checkbox" 
                          className="sr-only" 
                          checked={data.includePainting}
                          onChange={(e) => setData({ ...data, includePainting: e.target.checked })}
                        />
                        <div className={`w-12 h-6 rounded-full transition-colors ${data.includePainting ? 'bg-emerald-500' : 'bg-zinc-200'}`} />
                        <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${data.includePainting ? 'translate-x-6' : ''}`} />
                      </div>
                      <span className="text-sm font-medium text-zinc-700">Incluir Pintura (Vão + Guias + Soleira)</span>
                    </label>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Result Section */}
          <div className="lg:col-span-5">
            <div className="sticky top-24">
              <AnimatePresence mode="wait">
                {result ? (
                  <motion.div
                    key="result"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="bg-zinc-900 text-white rounded-3xl shadow-2xl overflow-hidden"
                  >
                    <div className="p-8">
                      <div className="flex justify-between items-start mb-8">
                        <div>
                          <p className="text-zinc-400 text-xs font-bold uppercase tracking-widest mb-1">Valor Estimado</p>
                          <h3 className="text-4xl font-bold tracking-tight">{formatCurrency(result.totalPrice)}</h3>
                        </div>
                        <div className="bg-emerald-500/20 text-emerald-400 px-3 py-1 rounded-full text-xs font-bold">
                          PRONTO
                        </div>
                      </div>

                      <div className="space-y-4 mb-8">
                        <div className="flex justify-between text-sm border-b border-zinc-800 pb-2">
                          <span className="text-zinc-400">Área do Vão (c/ Rolo)</span>
                          <span className="font-mono">{result.area.toFixed(2)} m²</span>
                        </div>
                        <div className="flex justify-between text-sm border-b border-zinc-800 pb-2">
                          <span className="text-zinc-400">Peso Estimado</span>
                          <span className="font-mono">{result.weight.toFixed(1)} kg</span>
                        </div>
                        <div className="flex justify-between text-sm border-b border-zinc-800 pb-2">
                          <span className="text-zinc-400">Motor Selecionado</span>
                          <span className="font-mono">{result.motorModel}</span>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="flex justify-between text-sm">
                          <span className="text-zinc-400">Lâminas</span>
                          <span>{formatCurrency(result.doorPrice)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-zinc-400">Guias Laterais</span>
                          <span>{formatCurrency(result.guidePrice)}</span>
                        </div>
                        {result.spacerTubePrice > 0 && (
                          <div className="flex justify-between text-sm">
                            <span className="text-zinc-400">Tubo Afastamento</span>
                            <span>{formatCurrency(result.spacerTubePrice)}</span>
                          </div>
                        )}
                        {result.telescopicGuidePrice > 0 && (
                          <div className="flex justify-between text-sm">
                            <span className="text-zinc-400">Guia Telescópica</span>
                            <span>{formatCurrency(result.telescopicGuidePrice)}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-sm">
                          <span className="text-zinc-400">Eixo Enrolador</span>
                          <span>{formatCurrency(result.shaftPrice)}</span>
                        </div>
                        {result.controlUnitPrice > 0 && (
                          <div className="flex justify-between text-sm">
                            <span className="text-zinc-400">Central de Comando</span>
                            <span>{formatCurrency(result.controlUnitPrice)}</span>
                          </div>
                        )}
                        {result.accessoriesPrice > 0 && (
                          <div className="flex justify-between text-sm">
                            <span className="text-zinc-400">Acessórios</span>
                            <span>{formatCurrency(result.accessoriesPrice)}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-sm">
                          <span className="text-zinc-400">Kit Motor</span>
                          <span>{formatCurrency(result.motorPrice)}</span>
                        </div>
                        {result.paintingPrice > 0 && (
                          <div className="flex justify-between text-sm">
                            <span className="text-zinc-400">Pintura Eletrostática</span>
                            <span>{formatCurrency(result.paintingPrice)}</span>
                          </div>
                        )}
                        {result.freightPrice > 0 && (
                          <div className="flex justify-between text-sm">
                            <span className="text-zinc-400">Frete</span>
                            <span>{formatCurrency(result.freightPrice)}</span>
                          </div>
                        )}
                        {result.installationPrice > 0 && (
                          <div className="flex justify-between text-sm">
                            <span className="text-zinc-400">Mão de Obra</span>
                            <span>{formatCurrency(result.installationPrice)}</span>
                          </div>
                        )}
                        {result.discountAmount > 0 && (
                          <div className="flex justify-between text-sm text-emerald-400 font-medium">
                            <span>Desconto ({data.discountPercentage}%)</span>
                            <span>-{formatCurrency(result.discountAmount)}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="bg-zinc-800 p-6 flex flex-col gap-3">
                      <button 
                        onClick={sharePDFViaWhatsApp}
                        className="w-full bg-emerald-700 hover:bg-emerald-600 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-colors"
                      >
                        <Share2 className="w-4 h-4" />
                        Enviar PDF via WhatsApp
                      </button>
                      <button 
                        onClick={handleWhatsApp}
                        className="w-full bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-400 font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-colors"
                      >
                        <Send className="w-4 h-4" />
                        Enviar Resumo (Texto)
                      </button>
                      <button 
                        onClick={exportQuoteToExcel}
                        className="w-full bg-white/5 hover:bg-white/10 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-colors"
                      >
                        <Download className="w-4 h-4" />
                        Exportar Orçamento (Excel)
                      </button>
                      <button 
                        onClick={generatePDF}
                        className="w-full bg-white/5 hover:bg-white/10 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-colors"
                      >
                        <FileDown className="w-4 h-4" />
                        Gerar PDF do Orçamento
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="bg-white border-2 border-dashed border-zinc-200 rounded-3xl p-12 text-center"
                  >
                    <div className="w-16 h-16 bg-zinc-50 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Info className="w-8 h-8 text-zinc-300" />
                    </div>
                    <h3 className="text-zinc-900 font-bold mb-2">Aguardando Dimensões</h3>
                    <p className="text-zinc-500 text-sm leading-relaxed">
                      Insira a largura e altura do vão para calcular o orçamento instantaneamente.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="mt-6 p-4 bg-zinc-100 rounded-xl flex gap-3 items-start">
                <CheckCircle2 className="w-5 h-5 text-zinc-400 shrink-0 mt-0.5" />
                <p className="text-xs text-zinc-500 leading-relaxed">
                  Os valores apresentados são estimativas baseadas em preços médios de mercado. 
                  Para um orçamento final, é necessária uma visita técnica ao local.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Settings Modal */}
      <AnimatePresence>
        {isSettingsOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSettingsOpen(false)}
              className="absolute inset-0 bg-zinc-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Database className="w-5 h-5 text-zinc-900" />
                  <h2 className="font-bold text-xl">Configurações de Preços</h2>
                </div>
                <button 
                  onClick={() => setIsSettingsOpen(false)}
                  className="p-2 hover:bg-zinc-100 rounded-full transition-colors"
                >
                  <X className="w-5 h-5 text-zinc-400" />
                </button>
              </div>

              <div className="p-8 space-y-8 max-h-[70vh] overflow-y-auto">
                <div className="space-y-4">
                  <h3 className="font-bold text-zinc-900 flex items-center gap-2">
                    <Upload className="w-4 h-4" />
                    Importar do Excel
                  </h3>
                  <p className="text-sm text-zinc-500 leading-relaxed">
                    Você pode atualizar todos os preços (lâminas, motores, guias, tubos e instalação) enviando um arquivo Excel. 
                    Use o template abaixo para garantir o formato correto.
                  </p>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <button 
                      onClick={resetToDefaults}
                      className="flex items-center justify-center gap-2 px-6 py-4 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 font-bold rounded-2xl transition-all"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Restaurar Padrões
                    </button>

                    <button 
                      onClick={downloadTemplate}
                      className="flex items-center justify-center gap-2 px-6 py-4 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 font-bold rounded-2xl transition-all"
                    >
                      <Download className="w-4 h-4" />
                      Baixar Template
                    </button>
                    
                    <label className="flex items-center justify-center gap-2 px-6 py-4 bg-zinc-900 hover:bg-zinc-800 text-white font-bold rounded-2xl transition-all cursor-pointer">
                      <Upload className="w-4 h-4" />
                      Upload Excel
                      <input 
                        type="file" 
                        className="sr-only" 
                        accept=".xlsx, .xls"
                        onChange={handleFileUpload}
                      />
                    </label>
                  </div>
                </div>

                <div className="pt-6 border-t border-zinc-100">
                  <h3 className="font-bold text-zinc-900 mb-4">Resumo Atual</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-500">Lâminas Cadastradas:</span>
                      <span className="font-bold">{doorTypes.length}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-500">Motores Cadastrados:</span>
                      <span className="font-bold">{motors.length}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-500">Guias Cadastradas:</span>
                      <span className="font-bold">{guides.length}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-500">Tubos Cadastrados:</span>
                      <span className="font-bold">{spacerTubes.length}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-500">Guias Telescópicas:</span>
                      <span className="font-bold">{telescopicGuides.length}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-500">Centrais Cadastradas:</span>
                      <span className="font-bold">{controlUnits.length}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-500">Acessórios Cadastrados:</span>
                      <span className="font-bold">{accessories.length}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-500">Eixos Cadastrados:</span>
                      <span className="font-bold">{shafts.length}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-500">Instalação Base:</span>
                      <span className="font-bold">{formatCurrency(installation.base)}</span>
                    </div>
                    <div className="flex justify-between text-sm items-center pt-2">
                      <span className="text-zinc-500">Pintura (m²):</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-zinc-400">R$</span>
                        <input 
                          type="number"
                          value={paintingPricePerM2}
                          onChange={(e) => setPaintingPricePerM2(Number(e.target.value))}
                          className="w-20 px-2 py-1 bg-white border border-zinc-200 rounded text-right font-bold text-sm"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6 bg-zinc-50 border-t border-zinc-100 flex justify-end">
                <button 
                  onClick={() => setIsSettingsOpen(false)}
                  className="px-8 py-3 bg-zinc-900 text-white font-bold rounded-xl hover:bg-zinc-800 transition-all"
                >
                  Concluir
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <footer className="max-w-5xl mx-auto px-4 py-12 border-t border-zinc-200 mt-12">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2 opacity-50">
            <Calculator className="w-4 h-4" />
            <span className="font-bold text-sm tracking-tight">OrçaPorta v1.1</span>
          </div>
          <div className="flex gap-8 text-xs font-medium text-zinc-400 uppercase tracking-widest">
            <a href="#" className="hover:text-zinc-900 transition-colors">Termos</a>
            <a href="#" className="hover:text-zinc-900 transition-colors">Privacidade</a>
            <a href="#" className="hover:text-zinc-900 transition-colors">Suporte</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
