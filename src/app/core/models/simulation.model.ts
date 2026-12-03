import { KnowledgeClassification, SourceReference } from './source-reference.model';

export type SimulationScreenId =
  | 'escritorio'
  | 'no-disponible'
  | 'disponible-espera'
  | 'disponible-lista'
  | 'servicio-calle'
  | 'datos-servicio'
  | 'esperando-cliente'
  | 'oferta-vale'
  | 'viaje-origen'
  | 'viaje-destino'
  | 'servicio-calle-en-curso'
  | 'info-viaje'
  | 'completar-servicio'
  | 'form-vale'
  | 'mensajes'
  | 'menu-lateral'
  | 'perfil'
  | 'historial'
  | 'llegadas'
  | 'informes'
  | 'claves'
  | 'normas-conducta'
  | 'pagos-recargas'
  | 'cobrar-vales'
  | 'dlg-cambiar-estado'
  | 'dlg-alerta'
  | 'dlg-confirmar-finalizar'
  | 'dlg-recarga-exitosa';

export interface SimulationScreenMeta {
  readonly id: SimulationScreenId;
  readonly title: string;
  readonly isModalOrDrawer: boolean;
  readonly defaultReferenceCaptureId: string;
  readonly source: SourceReference;
}

export type SimulatorStateId =
  | 'S01'
  | 'S02'
  | 'S03'
  | 'S04'
  | 'S05'
  | 'S06'
  | 'S07'
  | 'S08'
  | 'S09'
  | 'S10'
  | 'S11'
  | 'S12'
  | 'S13'
  | 'S14'
  | 'S15'
  | 'S16'
  | 'S17'
  | 'S18'
  | 'S19'
  | 'S20'
  | 'S21'
  | 'S22'
  | 'S23'
  | 'S24'
  | 'S25'
  | 'S26'
  | 'S27'
  | 'S28'
  | 'S29'
  | 'S30'
  | 'S31';

export type DriverAvailabilityStatus = 'NO_DISPONIBLE' | 'DISPONIBLE' | 'SERVICIO_CALLE';
export type PaymentMethodKind = 'EFECTIVO' | 'YAPE' | 'VALE_CORPORATIVO';
export type SimulatorTheme = 'light' | 'dark';
export type ActiveTripKind = 'CALLE' | 'APP' | 'VALE';
export type AirportTab = 'SALIDAS' | 'LLEGADAS';
export type ConductCategory =
  | 'OBJETIVO'
  | 'LEVES'
  | 'GRAVES'
  | 'MUY_GRAVES'
  | 'CONSECUENCIAS';

export interface VoucherDraft {
  readonly companyName: string;
  readonly passengers: readonly string[];
  readonly destinations: readonly string[];
  readonly additionalNote: string;
  readonly isSavedPreliminary: boolean;
}

export interface ActiveTripState {
  readonly kind: ActiveTripKind;
  readonly passengerName: string;
  readonly origin: string;
  readonly destination: string;
  readonly paymentMethod: PaymentMethodKind;
  readonly priceSoles: number;
  readonly isPetFriendly: boolean;
  readonly passengerRatingGiven: number;
  readonly passengerObservation: string;
}

export interface RechargeContextState {
  readonly showEmptyState: boolean;
  readonly servicesLast7Days: number;
  readonly selectedVoucherIds: readonly string[];
  readonly totalSelectedSoles: number;
}

export interface SimulationFiltersState {
  readonly historyOnlyVouchers: boolean;
  readonly historyFromDate: string;
  readonly historyToDate: string;
  readonly airportTab: AirportTab;
  readonly conductCategory: ConductCategory;
  readonly conductSearchQuery: string;
  readonly showDeliveryRequests: boolean;
}

export interface OperatorMessageItem {
  readonly id: string;
  readonly text: string;
  readonly time: string;
  readonly fromDriver: boolean;
}

export interface SimulationNotice {
  readonly classification: KnowledgeClassification;
  readonly message: string;
  readonly sourceRef?: SourceReference;
}

export interface SimulationState {
  readonly currentStateId: SimulatorStateId;
  readonly previousStateId: SimulatorStateId | null;
  readonly activeScreenId: SimulationScreenId;
  readonly activeOverlayId: SimulationScreenId | null;
  readonly theme: SimulatorTheme;
  readonly driverStatus: DriverAvailabilityStatus;
  readonly driverBalanceSoles: number;
  readonly zoneName: string;
  readonly vehiclesInZone: number;
  readonly selectedOfferId: string | null;
  readonly quotedPriceSoles: number;
  readonly activeTrip: ActiveTripState | null;
  readonly voucherDraft: VoucherDraft;
  readonly rechargeContext: RechargeContextState;
  readonly filters: SimulationFiltersState;
  readonly operatorMessages: readonly OperatorMessageItem[];
  readonly lastNotice: SimulationNotice | null;
}

export interface SimulationTransition {
  readonly id: string;
  readonly from: SimulatorStateId | readonly SimulatorStateId[];
  readonly event: SimulationActionType;
  readonly conditionDescription?: string;
  readonly actionDescription: string;
  readonly to: SimulatorStateId;
  readonly classification: KnowledgeClassification;
  readonly source: SourceReference;
}

export type SimulationActionType =
  | 'OPEN_APP'
  | 'OPEN_CHANGE_STATE_MODAL'
  | 'CLOSE_MODAL'
  | 'SELECT_STATE_DISPONIBLE'
  | 'SELECT_STATE_CALLE'
  | 'SELECT_STATE_NO_DISPONIBLE'
  | 'TOGGLE_OFFERS_ARRIVAL'
  | 'SELECT_OFFER'
  | 'ADJUST_QUOTE_PRICE'
  | 'SUBMIT_QUOTE'
  | 'CANCEL_QUOTE'
  | 'SIMULATE_CLIENT_ACCEPT_QUOTE'
  | 'SIMULATE_CLIENT_REJECT_QUOTE'
  | 'RECEIVE_VOUCHER_OFFER'
  | 'ACCEPT_VOUCHER_OFFER'
  | 'REJECT_VOUCHER_OFFER'
  | 'START_STREET_SERVICE'
  | 'ARRIVE_AT_PICKUP_EN_SITIO'
  | 'START_TRIP_INICIAR_SERVICIO'
  | 'OPEN_TRIP_INFO'
  | 'BACK_FROM_SUBSCREEN'
  | 'CANCEL_ACTIVE_TRIP'
  | 'FINISH_TRIP_FINALIZAR'
  | 'OPEN_VOUCHER_FORM'
  | 'SAVE_VOUCHER_PRELIMINARY'
  | 'SET_PASSENGER_RATING'
  | 'REQUEST_COMPLETE_SERVICE'
  | 'CONFIRM_FINISH_SERVICE'
  | 'OPEN_OPERATOR_CHAT'
  | 'SEND_OPERATOR_MESSAGE'
  | 'OPEN_EMERGENCY_MODAL'
  | 'CONFIRM_SEND_EMERGENCY'
  | 'OPEN_HAMBURGER_MENU'
  | 'CLOSE_HAMBURGER_MENU'
  | 'NAV_MENU_PERFIL'
  | 'NAV_MENU_HISTORIAL'
  | 'NAV_MENU_LLEGADAS'
  | 'NAV_MENU_INFORMES'
  | 'NAV_INFORMES_CLAVES'
  | 'NAV_INFORMES_NORMAS'
  | 'NAV_MENU_RECARGAS'
  | 'NAV_RECARGAS_COBRAR_VALES'
  | 'NAV_RECARGAS_MOVIMIENTOS'
  | 'TOGGLE_VOUCHER_CHECKBOX'
  | 'SUBMIT_RECHARGE'
  | 'ACK_RECHARGE_SUCCESS'
  | 'TOGGLE_NIGHT_MODE'
  | 'TOGGLE_HISTORY_ONLY_VOUCHERS'
  | 'SET_HISTORY_DATE_RANGE'
  | 'SET_AIRPORT_TAB'
  | 'SET_CONDUCT_FILTER'
  | 'TOGGLE_PROFILE_DELIVERIES'
  | 'TAP_UNDOCUMENTED_OPTION'
  | 'SIMULATE_EXTERNAL_SHORTCUT';

export interface SimulationAction {
  readonly type: SimulationActionType;
  readonly payload?: Readonly<Record<string, unknown>>;
}

export interface SimulationRulesConfig {
  readonly appVersionShown: '5.1.1';
  readonly currencySymbol: 'S/';
  readonly defaultStreetSuggestedPrice: 6.5;
  readonly quoteStepSoles: 0.5;
  readonly minQuoteSoles: 5.0;
  readonly maxQuoteSoles: 150.0;
  readonly waitingTimeSolesPer3Minutes: 1.0;
  readonly rechargeWindowDays: 7;
  readonly rechargeUnconfirmedWindowDays: 15;
  readonly reducedCommissionThresholdTrips: 50;
  readonly reducedCommissionPercent: 2;
  readonly forbiddenVoucherNotePatterns: readonly string[];
}

export interface SimulationSeedData {
  readonly schemaVersion?: number;
  readonly useAnonymizedNamesInSimulator?: boolean;
  readonly [key: string]: unknown;
}
