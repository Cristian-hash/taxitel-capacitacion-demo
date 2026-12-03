import {
  Capture,
  Highlight,
  Hotspot,
  ModuleIndexEntry,
  Procedure,
  ProgressStore,
  SimulationAction,
  SimulationActionType,
  SimulationRulesConfig,
  SimulationScreenMeta,
  SimulationState,
  SimulationTransition,
  SourceReference,
  Step,
  TourConfig,
  TourStep,
  TourTarget,
  TrainingModule,
  UserProgressState,
} from './index';

describe('Core TypeScript contracts (§10.2)', () => {
  it('models SourceReference, ModuleIndexEntry, TrainingModule, Procedure, Step, Capture, Highlight and Hotspot', () => {
    const source: SourceReference = {
      document: 'Parte_2_ok.pdf',
      page: 5,
      duplicateSources: [{ document: 'PARTE_3_ok.pdf', page: 20 }],
      classification: 'DOC',
      evidenceNote: 'Datos del servicio y negociación de precio.',
    };

    const highlight: Highlight = {
      id: 'hl-p2-s04-aceptar',
      kind: 'pulse',
      rect: { x: 0, y: 90, w: 100, h: 10 },
      label: 'Enviar precio',
      badgeNumber: 2,
      color: 'green',
    };

    const hotspot: Hotspot = {
      id: 'hs-p2-s04-aceptar',
      rect: { x: 0, y: 90, w: 100, h: 10 },
      ariaLabel: 'Botón ACEPTAR',
      correct: true,
      feedbackOnSelect: 'Propuesta enviada',
    };

    const capture: Capture = {
      imageId: 'p2-pg05-datos-servicio',
      src: '/content/parte2/img/p2-pg05-datos-servicio.webp',
      alt: 'Pantalla Datos del servicio',
      caption: 'Negocia con − / + y toca ACEPTAR',
      width: 277,
      height: 536,
      annotationsBaked: false,
      source,
      highlights: [highlight],
      hotspots: [hotspot],
    };

    const procedure: Procedure = {
      id: 'p2-proc-cotizar',
      order: 2,
      title: 'Seleccionar servicio y enviar propuesta de precio',
      summary: 'Abrir Datos del servicio y ajustar el monto.',
      stepIds: ['p2-s04', 'p2-s05'],
    };

    const explanatoryStep: Step = {
      id: 'p2-s05',
      order: 5,
      procedureId: procedure.id,
      modality: 'EXPLICATIVO',
      title: 'Esperando respuesta del cliente',
      instruction: 'Observa el contador de conductores en cotización.',
      tips: ['Mantén visible la barra superior'],
      businessRuleIds: ['RN-11'],
      source: { document: 'Parte_2_ok.pdf', page: 6, classification: 'DOC' },
      captures: [capture],
    };

    const practicalStep: Step = {
      id: 'p2-s04',
      order: 4,
      procedureId: procedure.id,
      modality: 'PRACTICO',
      title: 'Datos del servicio',
      instruction: 'Ajusta el precio y toca ACEPTAR.',
      tips: [],
      businessRuleIds: ['RN-10'],
      source,
      captures: [capture],
      practiceConfig: {
        prompt: 'Toca ACEPTAR',
        targetHotspotId: hotspot.id,
        successMessage: '¡Correcto!',
        errorMessage: 'Toca el botón verde ACEPTAR',
        allowSkip: true,
      },
      simulatorScreenId: 'datos-servicio',
    };

    const moduleEntry: ModuleIndexEntry = {
      id: 'parte2',
      order: 2,
      title: 'Realizar un Viaje por Aplicativo',
      summary: 'Aprende a recibir servicios y cotizar.',
      icon: 'app-trip',
      sourceDocument: 'Parte_2_ok.pdf',
      pageRange: [1, 12],
      totalProcedures: 5,
      totalSteps: 11,
      estimatedMinutes: 10,
      contentUrl: '/content/parte2/module.json',
      relatedTourId: 'sim-mission-app',
      status: 'draft',
    };

    const trainingModule: TrainingModule = {
      id: 'parte2',
      schemaVersion: 2,
      title: moduleEntry.title,
      description: moduleEntry.summary,
      source: { document: 'Parte_2_ok.pdf', page: 1, classification: 'DOC' },
      procedures: [procedure],
      steps: [practicalStep, explanatoryStep],
    };

    expect(trainingModule.schemaVersion).toBe(2);
    expect(trainingModule.steps[0].practiceConfig?.allowSkip).toBe(true);
    expect(capture.highlights[0].badgeNumber).toBe(2);
    expect(capture.hotspots[0].correct).toBe(true);
  });

  it('models TourConfig, TourStep and the three discriminated TourTarget kinds', () => {
    const captureTarget: TourTarget = {
      kind: 'capture-rect',
      captureId: 'p1-pg04-no-disp-btn',
      rect: { x: 40, y: 80, w: 20, h: 15 },
    };
    const domTarget: TourTarget = {
      kind: 'dom-selector',
      tourId: 'btn-aceptar-cotizacion',
      requiredScreenId: 'datos-servicio',
    };
    const centerTarget: TourTarget = { kind: 'stage-center' };

    const steps: readonly TourStep[] = [
      {
        id: 't-step-1',
        order: 1,
        modality: 'EXPLICATIVO',
        title: 'Bienvenida',
        body: 'Inicia el recorrido.',
        tips: [],
        target: centerTarget,
        preferredPlacement: 'auto',
        allowSkip: true,
        source: { document: 'PARTE_1.pdf', page: 1, classification: 'DOC' },
      },
      {
        id: 't-step-2',
        order: 2,
        modality: 'PRACTICO',
        title: 'Cambiar estado',
        body: 'Pulsa el botón naranja.',
        tips: ['Está en la barra inferior'],
        target: captureTarget,
        preferredPlacement: 'top',
        allowSkip: true,
        expectedAction: {
          targetId: 'hs-cambiar-estado',
          actionType: 'OPEN_CHANGE_STATE_MODAL',
        },
        source: { document: 'PARTE_1.pdf', page: 4, classification: 'DOC' },
      },
      {
        id: 't-step-3',
        order: 3,
        modality: 'CONDICIONAL',
        title: 'Agregar pasajeros',
        body: 'Añade al menos 2 pasajeros en el vale.',
        tips: [],
        target: domTarget,
        preferredPlacement: 'right',
        allowSkip: true,
        condition: {
          field: 'voucherDraft.passengers.length',
          operator: 'gte',
          value: 2,
          description: 'Mínimo 2 pasajeros',
        },
        source: { document: 'PARTE_4_ok.pdf', page: 5, classification: 'DOC' },
      },
    ];

    const tour: TourConfig = {
      id: 'sim-mission-vales',
      title: 'Misión 4: Vales Corporativos',
      description: 'Completa un vale corporativo.',
      scope: 'simulator-live',
      initialSimulatorScenarioId: 'voucher-offer',
      steps,
    };

    expect(tour.steps).toHaveLength(3);
    expect(tour.steps[0].target.kind).toBe('stage-center');
    expect(tour.steps[1].target.kind).toBe('capture-rect');
    expect(tour.steps[2].target.kind).toBe('dom-selector');
  });

  it('models SimulationScreenMeta, SimulationState, SimulationTransition, SimulationAction, SimulationRulesConfig and ProgressStore', () => {
    const screenMeta: SimulationScreenMeta = {
      id: 'viaje-origen',
      title: 'Viaje hacia el cliente',
      isModalOrDrawer: false,
      defaultReferenceCaptureId: 'p2-pg07-en-sitio',
      source: { document: 'Parte_2_ok.pdf', page: 7, classification: 'DOC' },
    };

    const actionType: SimulationActionType = 'SIMULATE_EXTERNAL_SHORTCUT';
    const action: SimulationAction = {
      type: actionType,
      payload: { app: 'Waze' },
    };

    const transition: SimulationTransition = {
      id: 'TR-30',
      from: ['S09', 'S10', 'S11', 'S13'],
      event: action.type,
      actionDescription: 'Muestra notificación local simulada sin salir de la app.',
      to: 'S09',
      classification: 'INF',
      source: { document: 'Parte_2_ok.pdf', page: 7, classification: 'INF' },
    };

    const state: SimulationState = {
      currentStateId: 'S09',
      previousStateId: 'S07',
      activeScreenId: 'viaje-origen',
      activeOverlayId: null,
      theme: 'light',
      driverStatus: 'DISPONIBLE',
      driverBalanceSoles: 480.75,
      zoneName: 'SEMIRURAL PACHACUTEC',
      vehiclesInZone: 1,
      selectedOfferId: 'offer-1',
      quotedPriceSoles: 21.5,
      activeTrip: {
        kind: 'APP',
        passengerName: 'CRHISTIAN',
        origin: 'Junin Mz.5 - Lt.1',
        destination: 'Aeropuerto de Arequipa',
        paymentMethod: 'EFECTIVO',
        priceSoles: 21.5,
        isPetFriendly: false,
        passengerRatingGiven: 0,
        passengerObservation: '',
      },
      voucherDraft: {
        companyName: '',
        passengers: [],
        destinations: [],
        additionalNote: '',
        isSavedPreliminary: false,
      },
      rechargeContext: {
        showEmptyState: true,
        servicesLast7Days: 9,
        selectedVoucherIds: [],
        totalSelectedSoles: 0,
      },
      filters: {
        historyOnlyVouchers: false,
        historyFromDate: '2026-10-13',
        historyToDate: '2026-11-13',
        airportTab: 'LLEGADAS',
        conductCategory: 'OBJETIVO',
        conductSearchQuery: '',
        showDeliveryRequests: true,
      },
      operatorMessages: [
        { id: 'msg-1', text: 'NAVE PARA PRODISE', time: '01:10 AM', fromDriver: false },
      ],
      lastNotice: {
        classification: 'INF',
        message: 'Simulación: abriría Waze.',
        sourceRef: screenMeta.source,
      },
    };

    const rulesConfig: SimulationRulesConfig = {
      appVersionShown: '5.1.1',
      currencySymbol: 'S/',
      defaultStreetSuggestedPrice: 6.5,
      quoteStepSoles: 0.5,
      minQuoteSoles: 5.0,
      maxQuoteSoles: 150.0,
      waitingTimeSolesPer3Minutes: 1.0,
      rechargeWindowDays: 7,
      rechargeUnconfirmedWindowDays: 15,
      reducedCommissionThresholdTrips: 50,
      reducedCommissionPercent: 2,
      forbiddenVoucherNotePatterns: ['opinión', 'precio'],
    };

    const progressState: UserProgressState = {
      schemaVersion: 1,
      updatedAt: '2026-11-26T09:30:00.000Z',
      preferredTheme: 'light',
      modules: {
        parte1: {
          moduleId: 'parte1',
          status: 'not-started',
          lastStepIndex: 0,
          completedStepIds: [],
          skippedStepIds: [],
          completionCount: 0,
        },
        parte2: {
          moduleId: 'parte2',
          status: 'in-progress',
          lastStepIndex: 3,
          completedStepIds: ['p2-s01', 'p2-s02'],
          skippedStepIds: [],
          completionCount: 0,
        },
        parte3: {
          moduleId: 'parte3',
          status: 'not-started',
          lastStepIndex: 0,
          completedStepIds: [],
          skippedStepIds: [],
          completionCount: 0,
        },
        parte4: {
          moduleId: 'parte4',
          status: 'not-started',
          lastStepIndex: 0,
          completedStepIds: [],
          skippedStepIds: [],
          completionCount: 0,
        },
      },
      completedTourIds: [],
    };

    const memoryStore: ProgressStore = {
      load: () => progressState,
      save: () => undefined,
      reset: () => progressState,
    };

    expect(transition.event).toBe('SIMULATE_EXTERNAL_SHORTCUT');
    expect(state.driverBalanceSoles).toBe(480.75);
    expect(rulesConfig.reducedCommissionThresholdTrips).toBe(50);
    expect(memoryStore.load().schemaVersion).toBe(1);
  });
});
