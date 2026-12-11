/* WP Hydraulik, Kälte & Steuerung · v2.0.1
 * Standalone Home Assistant Custom Card (HACS-ready)
 *
 * Features in v2.0.0:
 * - Komplett generisch & unabhängig konfigurierbar (Visual UI Editor + YAML)
 * - Dynamische Sichtbarkeit: Leere/nicht konfigurierte Sensoren & Bereiche werden vollständig ausgeblendet
 * - Automatischer & manueller Dark Mode (auto / light / dark)
 * - Heizungsart grafisch wählbar: Heizkörper (HK), Fußbodenheizung (FBH) oder HK & FBH
 * - Aufgeräumtes Layout: Heizen & Warmwasser bündig neben dem Hydraulikschema, LPC-Leistungsbegrenzung darunter
 * - Live-Hydraulikschema inkl. Abtau-Statistik (Anzahl, Minuten, Abtau-Wärme) & negativem Abtau-Entzug
 * - Optionaler Kältekreislauf-Tab (blendet sich automatisch aus, wenn keine Kältesensoren konfiguriert sind)
 */

console.info(
  '%c WP HYDRAULIK · KÄLTE · STEUERUNG %c v2.0.1 ',
  'color:#fff;background:#0869d6;font-weight:700;padding:2px 6px;border-radius:4px 0 0 4px;',
  'color:#0869d6;background:#e5f2fb;font-weight:700;padding:2px 6px;border-radius:0 4px 4px 0;'
);

const WP_HKS_ENTITY_KEYS = Object.freeze([
  // Betriebszustand & Header
  'state_enum', 'state_text', 'maintenance', 'icing',
  // Hydraulik & Außeneinheit
  'outdoor', 'outdoor_smooth', 'modulation', 'fan', 'fan_pct',
  'electrical_power', 'heat_power', 'flow_target', 'flow_actual',
  'return_actual', 'delta', 'pressure', 'flow_rate', 'integral',
  // Steuerung: Heizen, Warmwasser & LPC
  'climate', 'heat_curve', 'cutoff', 'flow_min', 'flow_max',
  'ww_actual', 'ww_target', 'ww_device',
  'lpc', 'lpc_limit',
  // Kältekreislauf
  'air_inlet', 'evap_temp', 'suction_temp', 'hot_gas_temp', 'cond_temp',
  'eev_outlet_temp', 'eev_steps', 'four_way_cycles',
  'high_pressure', 'low_pressure',
  'superheat_actual', 'superheat_target',
  'subcooling_actual', 'subcooling_target',
]);

const KAELTE_KEYS = Object.freeze([
  'air_inlet', 'evap_temp', 'suction_temp', 'hot_gas_temp', 'cond_temp',
  'eev_outlet_temp', 'eev_steps', 'four_way_cycles',
  'high_pressure', 'low_pressure',
  'superheat_actual', 'superheat_target',
  'subcooling_actual', 'subcooling_target',
]);

const ENUM_LABELS = Object.freeze({
  standby: 'Standby',
  idle: 'Standby',
  off: 'Aus',
  frost_protect: 'Frostschutz',
  heat_prerun: 'Heizen · Vorlauf',
  heat_compressor_active: 'Heizen · Kompressor aktiv',
  heating: 'Heizen · Aktiv',
  heat: 'Heizen',
  heat_overrun: 'Heizen · Nachlauf',
  heat_compressor_shutdown: 'Heizen · Abschaltung',
  heat_compressor_blocked: 'Heizen · Kompressor gesperrt',
  heat_immersion_heater_active: 'Heizen · Heizstab aktiv',
  hwc_prerun: 'Warmwasser · Vorlauf',
  hwc_compressor_active: 'Warmwasser · Kompressor aktiv',
  hot_water: 'Warmwasser · Aktiv',
  dhw: 'Warmwasser · Aktiv',
  hwc_overrun: 'Warmwasser · Nachlauf',
  hwc_compressor_blocked: 'Warmwasser · Gesperrt',
  hwc_immersion_heater_active: 'Warmwasser · Heizstab aktiv',
  deicing_active: 'Abtauen · Kreislaufumkehr',
  defrost: 'Abtauen · Aktiv',
  defrosting: 'Abtauen · Aktiv',
  cool_compressor_active: 'Kühlen · Aktiv',
  cooling: 'Kühlen · Aktiv',
  air_purging_program_active: 'Entlüftungsprogramm',
  compressor_oil_heating_active: 'Ölheizung aktiv',
});

const UNAVAILABLE = new Set(['unknown', 'unavailable', 'none', '']);

function hasConfigValue(val) {
  if (Array.isArray(val)) return val.some((v) => typeof v === 'string' && v.trim() !== '');
  return typeof val === 'string' && val.trim() !== '';
}

class WPHydraulikKaelteSteuerungCard extends HTMLElement {
  static version = '2.0.1';

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = {};
    this._entities = {};
    this._hass = null;
    this._tab = 'hydraulik';
    this._busy = new Set();
    this._defrostStats = { count: 0, minutes: 0, ms: 0, kwh: 0, loaded: false };
    this._defrostBusy = false;
    this._lastDefrostFetch = 0;
    this._lastMode = '';
    this._mql = typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)')
      : null;
    this._onSchemeChange = () => this._applyTheme();
    this._build();
  }

  static getConfigElement() {
    return document.createElement('wp-hydraulik-kaelte-steuerung-card-editor');
  }

  static getStubConfig() {
    return {
      type: 'custom:wp-hydraulik-kaelte-steuerung-card',
      title: 'Wärmepumpe · Hydraulik & Steuerung',
      unit_name: 'Wärmepumpe',
      refrigerant: 'R290',
      theme: 'auto',
      heating_type: 'radiator',
      show_ww: true,
      default_tab: 'hydraulik',
      entities: {},
    };
  }

  setConfig(config = {}) {
    this._config = {
      title: 'Wärmepumpe · Hydraulik & Steuerung',
      unit_name: 'Wärmepumpe',
      refrigerant: 'R290',
      theme: 'auto',
      heating_type: 'radiator',
      show_ww: true,
      default_tab: 'hydraulik',
      ...config,
    };

    const rawEntities = config.entities && typeof config.entities === 'object' ? config.entities : {};
    const cleaned = {};
    for (const key of WP_HKS_ENTITY_KEYS) {
      if (hasConfigValue(rawEntities[key])) {
        cleaned[key] = rawEntities[key];
      }
    }
    this._entities = cleaned;

    this._applyTheme();
    this._applyHeatingType();
    this._updateVisibility();

    const hasKaelte = this._hasAny(KAELTE_KEYS);
    if (this._config.default_tab === 'kaelte' && hasKaelte) {
      this._setTab('kaelte');
    } else {
      this._setTab('hydraulik');
    }

    this._defrostStats = { count: 0, minutes: 0, ms: 0, kwh: 0, loaded: false };
    this._lastDefrostFetch = 0;
    this._paint();
    this._loadDefrostToday(true);
  }

  set hass(hass) {
    this._hass = hass;
    this._applyTheme();
    const mode = this._mode();
    const modeChangedToOrFromDefrost =
      this._lastMode && this._lastMode !== mode && (mode === 'defrost' || this._lastMode === 'defrost');
    this._lastMode = mode;

    this._paint();

    const interval = mode === 'defrost' ? 60000 : 300000;
    if (
      this.isConnected &&
      this._hasCfg('state_enum') &&
      (modeChangedToOrFromDefrost || Date.now() - this._lastDefrostFetch > interval)
    ) {
      this._loadDefrostToday(modeChangedToOrFromDefrost);
    }
  }

  getCardSize() { return 8; }
  getGridOptions() { return { columns: 'full', grid_columns: 'full' }; }

  connectedCallback() {
    if (this._mql?.addEventListener) this._mql.addEventListener('change', this._onSchemeChange);
    this._applyTheme();
    this._applyHeatingType();
    this._updateVisibility();
    this._paint();
    if (this._hasCfg('state_enum')) this._loadDefrostToday(true);
    this._timer = setInterval(() => {
      this._paint();
      if (this._hasCfg('state_enum')) this._loadDefrostToday();
    }, 60000);
  }

  disconnectedCallback() {
    if (this._mql?.removeEventListener) this._mql.removeEventListener('change', this._onSchemeChange);
    if (this._timer) clearInterval(this._timer);
  }

  // --- Theme & Heizungsart ---
  _isDark() {
    const t = String(this._config.theme || 'auto').toLowerCase();
    if (t === 'dark') return true;
    if (t === 'light') return false;
    if (typeof this._hass?.themes?.darkMode === 'boolean') return this._hass.themes.darkMode;
    return Boolean(this._mql?.matches);
  }

  _applyTheme() {
    this.dataset.theme = this._isDark() ? 'dark' : 'light';
  }

  _applyHeatingType() {
    const r = this.shadowRoot;
    const type = ['radiator', 'floor', 'both'].includes(this._config.heating_type)
      ? this._config.heating_type
      : 'radiator';

    const gRad = r.querySelector('#hk-graphic-radiator');
    const gFlr = r.querySelector('#hk-graphic-floor');
    const gBoth = r.querySelector('#hk-graphic-both');
    const lbl = r.querySelector('#hk-title-txt');

    if (gRad) gRad.style.display = type === 'radiator' ? '' : 'none';
    if (gFlr) gFlr.style.display = type === 'floor' ? '' : 'none';
    if (gBoth) gBoth.style.display = type === 'both' ? '' : 'none';
    if (lbl) {
      lbl.textContent = type === 'floor'
        ? 'Fußbodenheizung'
        : type === 'both'
          ? 'HK & FBH'
          : 'Heizkörper';
    }
  }

  _setTab(tab) {
    const hasKaelte = this._hasAny(KAELTE_KEYS);
    this._tab = tab === 'kaelte' && hasKaelte ? 'kaelte' : 'hydraulik';
    const r = this.shadowRoot;
    r.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === this._tab));
    const pHyd = r.querySelector('#pane-hydraulik');
    const pKae = r.querySelector('#pane-kaelte');
    if (pHyd) pHyd.hidden = this._tab !== 'hydraulik';
    if (pKae) pKae.hidden = this._tab !== 'kaelte';
  }

  // --- Konfigurations- & Zustandshilfen ---
  _hasCfg(key) {
    return hasConfigValue(this._entities[key]);
  }

  _hasAny(keys) {
    return keys.some((k) => this._hasCfg(k));
  }

  _entityDomain(key) {
    const src = this._entities[key];
    const id = Array.isArray(src) ? src.find((x) => typeof x === 'string' && x.trim() !== '') : src;
    if (typeof id !== 'string' || !id.includes('.')) return '';
    return id.trim().split('.')[0].toLowerCase();
  }

  _isWritableNum(key) {
    const d = this._entityDomain(key);
    return d === 'number' || d === 'input_number';
  }

  _flowFactorToLph() {
    const u = String(this._resolve('flow_rate').state?.attributes?.unit_of_measurement || 'l/h')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '');
    if (u === 'l/min' || u === 'l/m') return 60;
    if (u === 'l/s') return 3600;
    if (u === 'm³/h' || u === 'm3/h') return 1000;
    if (u === 'm³/min' || u === 'm3/min') return 60000;
    return 1;
  }

  _powerFactorToKw(key) {
    const u = String(this._resolve(key).state?.attributes?.unit_of_measurement || 'kw')
      .trim()
      .toLowerCase();
    return u === 'w' ? 0.001 : 1;
  }

  _resolve(key) {
    if (!this._hasCfg(key)) return { id: null, state: null };
    const src = this._entities[key];
    const ids = Array.isArray(src) ? src : [src];
    const states = this._hass?.states || {};
    for (const id of ids) {
      if (id && states[id] && !UNAVAILABLE.has(String(states[id].state).toLowerCase())) {
        return { id, state: states[id] };
      }
    }
    const first = ids.find((x) => typeof x === 'string' && x.trim() !== '') || null;
    return { id: first, state: first ? states[first] || null : null };
  }

  _raw(key) {
    const { state } = this._resolve(key);
    if (!state) return null;
    const s = String(state.state).trim();
    return UNAVAILABLE.has(s.toLowerCase()) ? null : s;
  }

  _num(key, fallback = NaN) {
    const r = this._raw(key);
    if (r === null) return fallback;
    const n = Number(String(r).replace(',', '.'));
    return Number.isFinite(n) ? n : fallback;
  }

  _fmt(val, digits = 1, unit = '') {
    if (!Number.isFinite(val)) return '—';
    const str = val.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });
    return unit ? `${str} ${unit}` : str;
  }

  _fmtEntity(key, digits = 1, fallbackUnit = '') {
    const { state } = this._resolve(key);
    const n = this._num(key);
    if (!Number.isFinite(n)) return '—';
    const u = state?.attributes?.unit_of_measurement || fallbackUnit;
    return this._fmt(n, digits, u);
  }

  _fmtPower(key) {
    const { state } = this._resolve(key);
    const n = this._num(key);
    if (!Number.isFinite(n)) return '—';
    const u = String(state?.attributes?.unit_of_measurement || 'W').toLowerCase();
    const watts = u === 'kw' ? n * 1000 : n;
    return Math.abs(watts) >= 1000 ? this._fmt(watts / 1000, 2, 'kW') : this._fmt(watts, 0, 'W');
  }

  _fmtDuration(ms) {
    if (!Number.isFinite(ms) || ms < 0) return '—';
    const totalMin = Math.floor(ms / 60000);
    if (totalMin < 1) return '< 1 min';
    const d = Math.floor(totalMin / 1440);
    const h = Math.floor((totalMin % 1440) / 60);
    const m = totalMin % 60;
    if (d > 0) return `${d}d ${h}h`;
    if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
    return `${m} min`;
  }

  _more(key) {
    const { id, state } = this._resolve(key);
    if (id && state) {
      this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: id }, bubbles: true, composed: true }));
    }
  }

  async _call(domain, service, data, busyKey = '') {
    if (!this._hass?.callService) return;
    if (busyKey && this._busy.has(busyKey)) return;
    if (busyKey) this._busy.add(busyKey);
    try {
      await this._hass.callService(domain, service, data);
    } catch (e) {
      console.error('WP Hydraulik/Kälte/Steuerung Service-Fehler:', e);
    } finally {
      if (busyKey) this._busy.delete(busyKey);
      this._paint();
    }
  }

  _mode() {
    const e = (this._raw('state_enum') || '').toLowerCase();
    if (!e) return 'standby';
    if (e === 'deicing_active' || e.includes('deicing') || e.includes('defrost') || e.includes('abtau') || e.includes('enteis')) return 'defrost';
    if (
      (e.startsWith('hwc_') || e.includes('hot_water') || e.includes('dhw') || e.includes('warmwasser')) &&
      !e.includes('blocked') && !e.includes('shutdown')
    ) return 'ww';
    if (
      (e.startsWith('heat_') || e === 'heat' || e === 'heating' || e === 'frost_protect' || e.includes('heizen')) &&
      !e.includes('blocked') && !e.includes('shutdown')
    ) return 'heating';
    return 'standby';
  }

  // --- Dynamische Sichtbarkeit aller konfigurierten/leeren Felder ---
  _updateVisibility() {
    const r = this.shadowRoot;
    if (!r) return;
    const showEl = (sel, vis) => {
      const el = r.querySelector(sel);
      if (el) el.hidden = !vis;
    };
    const showSvg = (sel, vis) => {
      r.querySelectorAll(sel).forEach((el) => {
        el.style.display = vis ? '' : 'none';
      });
    };

    // Header Badges
    const hasEnum = this._hasCfg('state_enum');
    const hasText = this._hasCfg('state_text');
    showEl('#badge-main', hasEnum);
    showEl('#badge-sub', hasText);
    showEl('#badge-time', hasEnum);
    showEl('.badges', hasEnum || hasText);

    // Header Pills
    const hasOut = this._hasCfg('outdoor');
    const hasOutSm = this._hasCfg('outdoor_smooth');
    const hasMaint = this._hasCfg('maintenance');
    const hasIcing = this._hasCfg('icing');
    showEl('#pill-out', hasOut || hasOutSm);
    const pillOut = r.querySelector('#pill-out');
    if (pillOut) pillOut.dataset.info = hasOut ? 'outdoor' : 'outdoor_smooth';
    const outLbl = r.querySelector('#pill-out-lbl');
    if (outLbl) {
      outLbl.textContent = hasOut && hasOutSm ? 'Außen · Gegl.' : hasOut ? 'Außen' : 'Außen (gegl.)';
    }
    showEl('#pill-maint', hasMaint);
    showEl('#pill-icing', hasIcing);
    showEl('.header-pills', hasOut || hasOutSm || hasMaint || hasIcing);

    // Tabs (Tab 2 nur anzeigen, wenn mind. 1 Kältesensor konfiguriert ist)
    const hasKaelte = this._hasAny(KAELTE_KEYS);
    showEl('.tabs', hasKaelte);
    if (!hasKaelte) this._setTab('hydraulik');

    // Hydraulik SVG: Abtau-Box
    const hasDefrostEnergy = hasEnum && ((this._hasCfg('flow_rate') && this._hasCfg('flow_actual') && this._hasCfg('return_actual')) || this._hasCfg('heat_power'));
    showSvg('#svg-defrost-box', hasEnum);
    if (hasEnum) {
      const dRect = r.querySelector('#defrost-bg');
      const dDiv = r.querySelector('#defrost-div');
      const dKwhGrp = r.querySelector('#defrost-kwh-grp');
      const dCntLbl = r.querySelector('#s-defrost-cnt-lbl');
      const dCntVal = r.querySelector('#s-defrost-cnt');
      if (hasDefrostEnergy) {
        if (dRect) { dRect.setAttribute('x', '366'); dRect.setAttribute('width', '214'); }
        if (dDiv) dDiv.style.display = '';
        if (dKwhGrp) dKwhGrp.style.display = '';
        if (dCntLbl) dCntLbl.setAttribute('x', '419');
        if (dCntVal) dCntVal.setAttribute('x', '419');
      } else {
        if (dRect) { dRect.setAttribute('x', '410'); dRect.setAttribute('width', '126'); }
        if (dDiv) dDiv.style.display = 'none';
        if (dKwhGrp) dKwhGrp.style.display = 'none';
        if (dCntLbl) dCntLbl.setAttribute('x', '473');
        if (dCntVal) dCntVal.setAttribute('x', '473');
      }
    }

    // Außeneinheit Zeilen dynamisch stapeln (keine leeren Lücken)
    const hasMod = this._hasCfg('modulation');
    const hasFan = this._hasCfg('fan') || this._hasCfg('fan_pct');
    const rowFan = r.querySelector('#row-fan');
    if (rowFan) rowFan.dataset.info = this._hasCfg('fan') ? 'fan' : 'fan_pct';
    const hasEl = this._hasCfg('electrical_power');
    const hasHeat = this._hasCfg('heat_power');
    const hasCop = hasHeat && hasEl;
    const hasPress = this._hasCfg('pressure');
    const hasFlow = this._hasCfg('flow_rate');

    const heatRect = r.querySelector('#rect-heat');
    const heatLbl = r.querySelector('#s-heat-lbl');
    const heatVal = r.querySelector('#s-heat');
    const copGrp = r.querySelector('#grp-cop');
    if (copGrp) copGrp.style.display = hasCop ? '' : 'none';
    if (heatRect && heatLbl && heatVal) {
      if (hasCop) {
        heatRect.setAttribute('width', '93');
        heatLbl.setAttribute('x', '78');
        heatVal.setAttribute('x', '78');
      } else {
        heatRect.setAttribute('width', '192');
        heatLbl.setAttribute('x', '128');
        heatVal.setAttribute('x', '128');
      }
    }

    const outdoorRows = [
      { id: '#row-mod', vis: hasMod, h: 28, gap: 5 },
      { id: '#row-fan', vis: hasFan, h: 28, gap: 5 },
      { id: '#row-el', vis: hasEl, h: 28, gap: 5 },
      { id: '#row-heat-cop', vis: hasHeat, h: 34, gap: 7 },
      { id: '#row-press', vis: hasPress, h: 38, gap: 6 },
      { id: '#row-flow', vis: hasFlow, h: 38, gap: 6 },
    ];
    let curY = 232;
    for (const row of outdoorRows) {
      const g = r.querySelector(row.id);
      if (!g) continue;
      if (row.vis) {
        g.style.display = '';
        g.setAttribute('transform', `translate(0 ${curY})`);
        curY += row.h + row.gap;
      } else {
        g.style.display = 'none';
      }
    }

    // Hydraulik SVG: Einzelboxen
    showSvg('#svg-vl-soll', this._hasCfg('flow_target'));
    showSvg('#svg-vl-ist', this._hasCfg('flow_actual'));
    showSvg('#svg-rl-ist', this._hasCfg('return_actual'));
    showSvg('#svg-delta', this._hasCfg('delta'));
    showSvg('#svg-delta-line', this._hasCfg('delta'));
    showSvg('#svg-integral', this._hasCfg('integral'));

    // WW-Speicher im Hydraulikschema
    const showWW = this._config.show_ww !== false;
    showSvg('#svg-ww-group', showWW);
    showSvg('#svg-ww-ist', showWW && this._hasCfg('ww_actual'));
    showSvg('#svg-ww-soll', showWW && this._hasCfg('ww_target'));
    showSvg('#svg-valve-group', showWW);

    // LPC Box (volle Breite unter Hydraulik & Steuerung)
    const hasLpc = this._hasCfg('lpc');
    const hasLpcLimit = this._hasCfg('lpc_limit');
    const showLpcBox = hasLpc || hasLpcLimit;
    showEl('#box-lpc', showLpcBox);
    showEl('#lpc-limit-wrap', hasLpcLimit);
    showEl('#lpc-hdr-btn', hasLpcLimit);
    showEl('#lpc-toggle-btn', hasLpc);
    const lpcGrid = r.querySelector('.lpc-grid');
    if (lpcGrid) lpcGrid.classList.toggle('single', !(hasLpc && hasLpcLimit));

    // Rechte Spalte: Heizen Box
    const hasClimate = this._hasCfg('climate');
    const climateDom = this._entityDomain('climate');
    const hasCurve = this._hasCfg('heat_curve');
    const hasCutoff = this._hasCfg('cutoff');
    const hasVlMin = this._hasCfg('flow_min');
    const hasVlMax = this._hasCfg('flow_max');
    const hasHeatDetails = hasCurve || hasCutoff || hasVlMin || hasVlMax;
    const showHeatBox = hasClimate || hasHeatDetails;
    showEl('#box-heizen', showHeatBox);
    showEl('#hk-badge', hasCurve);
    showEl('#heizen-setpoint', hasClimate);
    showEl('#heizen-stepper', hasClimate && ['climate', 'number', 'input_number'].includes(climateDom));
    showEl('#heizen-mode-field', hasClimate && climateDom === 'climate');
    showEl('#heizen-details', hasHeatDetails);
    showEl('#fld-heat_curve', hasCurve);
    showEl('#fld-cutoff', hasCutoff);
    showEl('#fld-flow_min', hasVlMin);
    showEl('#fld-flow_max', hasVlMax);
    const heatDetailsEl = r.querySelector('#heizen-details');
    if (heatDetailsEl && !hasClimate && hasHeatDetails) {
      heatDetailsEl.open = true;
    }

    // Rechte Spalte: Warmwasser Box (generisch: Soll, Ist, Betriebsart)
    const hasWwTarget = this._hasCfg('ww_target');
    const hasWwActual = this._hasCfg('ww_actual');
    const hasWwDev = this._hasCfg('ww_device');
    const showWwBox = showWW && (hasWwTarget || hasWwActual || hasWwDev);

    showEl('#box-ww', showWwBox);
    showEl('#ww-ist-lbl', hasWwActual);
    showEl('#ww-setpoint', hasWwTarget);
    showEl('#ww-stepper', hasWwTarget && this._isWritableNum('ww_target'));
    showEl('#fld-ww-dev', hasWwDev);

    // Read-Only Status für numerische Eingabefelder (wenn als sensor.* konfiguriert)
    for (const inp of r.querySelectorAll('[data-num]')) {
      const writable = this._isWritableNum(inp.dataset.num);
      inp.disabled = !writable;
      inp.readOnly = !writable;
    }

    // Rechte Spalte gesamt + Bündigkeit
    const showRightCol = showHeatBox || showWwBox;
    showEl('.right-col', showRightCol);
    const hydGrid = r.querySelector('.hyd-grid');
    if (hydGrid) hydGrid.classList.toggle('single-col', !showRightCol);

    r.querySelector('#box-heizen')?.classList.toggle('fill-end', showHeatBox && !showWwBox);
    r.querySelector('#box-ww')?.classList.toggle('fill-end', showWwBox);

    // Tab 2: Kältekreislauf Elemente
    for (const k of ['air_inlet', 'evap_temp', 'suction_temp', 'hot_gas_temp', 'cond_temp', 'eev_outlet_temp', 'eev_steps', 'four_way_cycles']) {
      showSvg(`[data-ksvg="${k}"]`, this._hasCfg(k));
    }
    showEl('#mob-evap', this._hasCfg('evap_temp'));
    showEl('#mob-cond', this._hasCfg('cond_temp'));
    showEl('#mob-4way', this._hasCfg('four_way_cycles'));
    const hasMobExtra = this._hasAny(['evap_temp', 'cond_temp', 'four_way_cycles']);
    r.querySelector('.refrig-mob-extra')?.classList.toggle('has-items', hasMobExtra);

    const hasHp = this._hasCfg('high_pressure');
    const hasLp = this._hasCfg('low_pressure');
    const hasEvapDt = this._hasCfg('air_inlet') && this._hasCfg('evap_temp');
    const hasSh = this._hasCfg('superheat_actual') || this._hasCfg('superheat_target');
    const hasSc = this._hasCfg('subcooling_actual') || this._hasCfg('subcooling_target');
    showEl('#pcard-hp', hasHp);
    showEl('#pcard-lp', hasLp);
    showEl('#pcard-evap-dt', hasEvapDt);
    showEl('#pcard-sh', hasSh);
    showEl('#pcard-sc', hasSc);
    const pSh = r.querySelector('#pcard-sh');
    if (pSh) pSh.dataset.info = this._hasCfg('superheat_actual') ? 'superheat_actual' : 'superheat_target';
    const pSc = r.querySelector('#pcard-sc');
    if (pSc) pSc.dataset.info = this._hasCfg('subcooling_actual') ? 'subcooling_actual' : 'subcooling_target';
    const hasPressStack = hasHp || hasLp || hasEvapDt || hasSh || hasSc;
    showEl('.press-stack', hasPressStack);
    r.querySelector('.refrig-body')?.classList.toggle('no-stack', !hasPressStack);

    // Außeneinheit Untertitel & Kältemittel-Badge
    const unitEl = r.querySelector('#svg-unit-name');
    if (unitEl) {
      const uName = (this._config.unit_name ?? '').trim();
      unitEl.textContent = uName;
      unitEl.style.display = uName ? '' : 'none';
    }
    const rBadge = r.querySelector('#r290-badge');
    if (rBadge) {
      const refName = (this._config.refrigerant ?? '').trim();
      rBadge.hidden = !refName;
    }
  }

  // --- Abtauen heute & Abtau-Wärme ---
  _parseHistory(historyObj, entityId, numeric = true) {
    return (historyObj?.[entityId] || [])
      .map((p) => {
        const rawState = p?.state ?? p?.s;
        const rt = p?.last_updated ?? p?.last_changed ?? p?.lu ?? p?.lc;
        const t = typeof rt === 'number' ? (rt < 1e12 ? rt * 1000 : rt) : Date.parse(rt);
        const v = numeric
          ? Number(String(rawState ?? '').replace(',', '.'))
          : String(rawState ?? '').toLowerCase();
        return { t, v };
      })
      .filter((p) => Number.isFinite(p.t) && (!numeric || Number.isFinite(p.v)))
      .sort((a, b) => a.t - b.t);
  }

  async _loadDefrostToday(force = false) {
    if (!this._hass?.callWS || this._defrostBusy || !this._hasCfg('state_enum')) return;
    if (!force && Date.now() - this._lastDefrostFetch < 60000) return;

    this._defrostBusy = true;
    this._lastDefrostFetch = Date.now();
    try {
      const now = new Date();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
      const idState = this._resolve('state_enum').id;
      const idFlow = this._resolve('flow_rate').id;
      const idVl = this._resolve('flow_actual').id;
      const idRl = this._resolve('return_actual').id;
      const idHeat = this._resolve('heat_power').id;
      const ids = [...new Set([idState, idFlow, idVl, idRl, idHeat].filter(Boolean))];
      if (!ids.length) return;

      const payload = await this._hass.callWS({
        type: 'history/history_during_period',
        start_time: startOfDay.toISOString(),
        end_time: now.toISOString(),
        entity_ids: ids,
        minimal_response: false,
        no_attributes: true,
        significant_changes_only: false,
      });

      const hist = payload?.states || payload || {};
      const sState = this._parseHistory(hist, idState, false);
      const sFlow = idFlow ? this._parseHistory(hist, idFlow, true) : [];
      const sVl = idVl ? this._parseHistory(hist, idVl, true) : [];
      const sRl = idRl ? this._parseHistory(hist, idRl, true) : [];
      const sHeat = idHeat ? this._parseHistory(hist, idHeat, true) : [];

      const isDeice = (v) =>
        v === 'deicing_active' || v.includes('deicing') || v.includes('defrost') || v.includes('abtau') || v.includes('enteis');

      const startMs = startOfDay.getTime();
      const endMs = now.getTime();

      // 1. Exakte Abtau-Anzahl & -Intervalle unabhängig von VL/RL/Durchfluss ermitteln
      const windows = [];
      let curStart = null;
      for (const pt of sState) {
        const active = isDeice(pt.v);
        if (active && curStart === null) {
          curStart = Math.max(startMs, pt.t);
        } else if (!active && curStart !== null) {
          const wEnd = Math.min(endMs, pt.t);
          if (wEnd > curStart) windows.push([curStart, wEnd]);
          curStart = null;
        }
      }
      if (curStart !== null && endMs > curStart) {
        windows.push([curStart, endMs]);
      }

      const count = windows.length;
      const defrostMs = windows.reduce((acc, [a, b]) => acc + (b - a), 0);
      const minutes = defrostMs > 0 ? Math.round(defrostMs / 60000) : 0;

      // 2. Abtau-Wärme im 10-Sekunden-Raster über alle Abtaufenster (+90s Nachlauf für Sensor-Trägheit)
      const valAt = (arr, idxRef, t) => {
        if (!arr.length) return [0, null];
        let i = idxRef;
        while (i + 1 < arr.length && arr[i + 1].t <= t) i++;
        if (arr[i].t <= t) return [i, arr[i].v];
        if (i === 0 && arr[0].t - t <= 120000) return [0, arr[0].v];
        return [i, null];
      };

      const flowFactor = this._flowFactorToLph();
      const heatFactor = this._powerFactorToKw('heat_power');
      const hasHydEnergy = Boolean(sFlow.length && sVl.length && sRl.length);
      const hasHeatHist = Boolean(sHeat.length);
      const stepMs = 10000;
      const stepHours = stepMs / 3600000;

      let iFl = 0, iVl = 0, iRl = 0, iHt = 0;
      let kwh = 0;

      if (hasHydEnergy || hasHeatHist) {
        for (let w = 0; w < windows.length; w++) {
          const [wStart, wEnd] = windows[w];
          const nextStart = w + 1 < windows.length ? windows[w + 1][0] : endMs;
          const tailEnd = Math.min(endMs, nextStart, wEnd + 90000);

          for (let t = wStart + stepMs / 2; t <= tailEnd; t += stepMs) {
            let added = false;
            if (hasHydEnergy) {
              let fl, vl, rl;
              [iFl, fl] = valAt(sFlow, iFl, t);
              [iVl, vl] = valAt(sVl, iVl, t);
              [iRl, rl] = valAt(sRl, iRl, t);
              const flLph = Number.isFinite(fl) ? fl * flowFactor : NaN;
              if (Number.isFinite(flLph) && Number.isFinite(vl) && Number.isFinite(rl) && flLph > 0 && rl > vl) {
                const powerKw = (flLph * (rl - vl) * 1.163) / 1000;
                kwh += powerKw * stepHours;
                added = true;
              }
            }
            if (!added && hasHeatHist) {
              let hp;
              [iHt, hp] = valAt(sHeat, iHt, t);
              if (Number.isFinite(hp) && hp < 0) {
                kwh += Math.abs(hp * heatFactor) * stepHours;
                added = true;
              }
            }
            // Im Nachlauf (> wEnd) abbrechen, sobald kein Wärmeentzug mehr stattfindet
            if (t > wEnd && !added) break;
          }
        }
      }

      this._defrostStats = { count, minutes, ms: defrostMs, kwh, loaded: true };
      this._paint();
    } catch (e) {
      console.error('WP Abtau-Statistik Fehler:', e);
    } finally {
      this._defrostBusy = false;
    }
  }

  // --- UI-Aufbau ---
  _build() {
    this.shadowRoot.innerHTML = `<style>
      :host{
        display:block;width:100%;max-width:none;box-sizing:border-box;container-type:inline-size;
        font-family:var(--paper-font-body1_-_font-family,system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif);
        /* Light Theme Tokens */
        --panel:#ffffff;
        --box-bg:#ffffff;
        --soft:#eff4f8;
        --soft-2:#f7fafc;
        --tab-track:#e8eef3;
        --tab-active:#ffffff;
        --line:#dce5ed;
        --line-strong:#b5cde2;
        --line-canvas:#c5d9e9;
        --text:#183249;
        --text-strong:#102844;
        --muted:#526f8e;
        --muted-2:#607487;
        --accent:#117da6;
        --blue:#0869d6;
        --orange:#d95016;
        --teal:#007b7e;
        --red:#c93826;
        --sw-active-bg:#edf7fd;
        --stepper-bg:#e8eef3;
        --stepper-hover:#dce5ed;
        --input-bg:#ffffff;
        /* Badges */
        --b-heat-bg:#fbe8dd; --b-heat-fg:#c94e1b;
        --b-ww-bg:#fde8e8;   --b-ww-fg:#c93826;
        --b-def-bg:#e3f2fd;  --b-def-fg:#0869d6;
        --b-stb-bg:#eef3f7;  --b-stb-fg:#526f8e;
        --b-sub-bg:#f4f7fa;  --b-sub-fg:#526f8e;
        --b-time-bg:#e3f5ec; --b-time-fg:#0b7a4b; --b-time-bd:#b7e4ce;
        --b-teal-bg:#ddf4ee; --b-teal-bd:#9fd5c7;
        /* SVG Tokens */
        --canvas-top:#edf7fd;
        --canvas-bot:#e5f2fb;
        --svg-dot:#b9d6e8;
        --svg-card:#ffffff;
        --svg-tile:#f7fbff;
        --svg-heat-bg:#edf7fd;
        --svg-stroke:#102844;
        --svg-fan:#203b55;
        --svg-fan-hub:#eaf4fc;
        --svg-rib:#8aa3b8;
        --svg-floor-slab:#e4eef6;
        --svg-bar-track:#e6eef4;
        --pipe-idle:#d0dde8;
        --pipe-hot:#f56a2b;
        --pipe-ww:#d93829;
        --pipe-cold:#2eacff;
        --pipe-flow:#ffffff;
        --tee-stroke:#0768b5;
        color:var(--text);
      }

      :host([data-theme="dark"]){
        --panel:var(--ha-card-background,var(--card-background-color,#161d26));
        --box-bg:#1c2531;
        --soft:#222e3d;
        --soft-2:#19222d;
        --tab-track:#111720;
        --tab-active:#243142;
        --line:#2c3b4e;
        --line-strong:#384c64;
        --line-canvas:#2e4157;
        --text:#dbe7f3;
        --text-strong:#f1f6fc;
        --muted:#91a8c0;
        --muted-2:#7f98b2;
        --accent:#38bdf8;
        --blue:#4da3ff;
        --orange:#ff7a3d;
        --teal:#2dd4bf;
        --red:#f87171;
        --sw-active-bg:rgba(56,189,248,.14);
        --stepper-bg:#273547;
        --stepper-hover:#32445b;
        --input-bg:#151d27;
        /* Badges */
        --b-heat-bg:rgba(255,122,61,.18);  --b-heat-fg:#ff915e;
        --b-ww-bg:rgba(248,113,113,.18);   --b-ww-fg:#fca5a5;
        --b-def-bg:rgba(77,163,255,.18);   --b-def-fg:#7cc0ff;
        --b-stb-bg:rgba(148,163,184,.16);  --b-stb-fg:#b4c5d8;
        --b-sub-bg:#222e3d;                --b-sub-fg:#a5bad0;
        --b-time-bg:rgba(45,212,191,.15);  --b-time-fg:#5eead4; --b-time-bd:rgba(45,212,191,.35);
        --b-teal-bg:rgba(45,212,191,.14);  --b-teal-bd:rgba(45,212,191,.38);
        /* SVG Tokens */
        --canvas-top:#13202e;
        --canvas-bot:#0f1924;
        --svg-dot:#22384f;
        --svg-card:#1b2532;
        --svg-tile:#151f2b;
        --svg-heat-bg:#16283a;
        --svg-stroke:#c7daec;
        --svg-fan:#8eb0cf;
        --svg-fan-hub:#223447;
        --svg-rib:#6d89a6;
        --svg-floor-slab:#243547;
        --svg-bar-track:#253445;
        --pipe-idle:#33475e;
        --pipe-hot:#ff7838;
        --pipe-ww:#ef4444;
        --pipe-cold:#38bdf8;
        --pipe-flow:#e0f2fe;
        --tee-stroke:#7dd3fc;
      }

      *{box-sizing:border-box}
      ha-card{display:block;padding:16px;border:1px solid var(--line);border-radius:16px;background:var(--panel);box-shadow:var(--ha-card-box-shadow,none);color:var(--text)}
      button,input,select{font:inherit;color:inherit}
      button{cursor:pointer;border:0;background:none}
      button:disabled,input:disabled,select:disabled{opacity:.45;cursor:default}
      [hidden]{display:none!important}
      .click{cursor:pointer;transition:border-color .15s,background-color .15s,filter .15s}
      .click:hover{border-color:var(--accent)!important}

      /* Header */
      .topbar{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding-bottom:12px;border-bottom:1px solid var(--line);margin-bottom:12px}
      .title-wrap{display:flex;flex-direction:column;gap:6px}
      .badges{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
      .badge{display:inline-flex;align-items:center;gap:6px;padding:4px 11px;border-radius:20px;font-size:12px;font-weight:700;background:var(--b-stb-bg);color:var(--b-stb-fg);border:1px solid transparent}
      .badge.sub{font-weight:600;background:var(--b-sub-bg);color:var(--b-sub-fg)}
      .badge.time-pill{font-weight:700;background:var(--b-time-bg);color:var(--b-time-fg);border-color:var(--b-time-bd)}
      .badge[data-mode=heating]{background:var(--b-heat-bg);color:var(--b-heat-fg)}
      .badge[data-mode=ww]{background:var(--b-ww-bg);color:var(--b-ww-fg)}
      .badge[data-mode=defrost]{background:var(--b-def-bg);color:var(--b-def-fg)}
      .badge[data-mode=standby]{background:var(--b-stb-bg);color:var(--b-stb-fg)}
      .dot{width:8px;height:8px;border-radius:50%;background:currentColor}
      .title{font-size:20px;font-weight:750;margin:0;color:var(--text-strong)}
      .header-pills{display:flex;gap:8px;flex-wrap:wrap}
      .hpill{border:1px solid var(--line);border-radius:10px;padding:7px 12px;min-width:114px;text-align:left;background:var(--box-bg)}
      .hpill small{display:block;font-size:12px;color:var(--muted);margin-bottom:2px}
      .hpill strong{font-size:14.5px;font-weight:700;color:var(--text-strong)}

      /* 2 Tabs */
      .tabs{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;background:var(--tab-track);padding:5px;border-radius:12px;margin-bottom:14px}
      .tab{padding:9px 8px;border-radius:9px;font-size:13.5px;font-weight:600;color:var(--muted);text-align:center;transition:background-color .15s,color .15s}
      .tab.active{background:var(--tab-active);color:var(--text-strong);box-shadow:0 1px 3px rgba(0,0,0,.12)}

      /* Layout Tab 1 */
      .hyd-grid{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(300px,1fr);gap:14px;align-items:stretch}
      .hyd-grid.single-col{grid-template-columns:1fr}
      .left-col,.right-col{display:flex;flex-direction:column;gap:12px;min-width:0}
      .box{border:1px solid var(--line);border-radius:14px;padding:13px 14px;background:var(--box-bg)}
      .box.fill-end{flex:1;display:flex;flex-direction:column;justify-content:flex-start}
      .box-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:9px;flex-wrap:wrap}
      .box-head h3{margin:0;font-size:15px;font-weight:700;color:var(--text-strong)}
      .box-head span{font-size:12px;color:var(--muted)}
      .hyd-canvas{border:1px solid var(--line-canvas);border-radius:14px;background:linear-gradient(180deg,var(--canvas-top),var(--canvas-bot));overflow:hidden;flex:1;display:flex;align-items:center}
      .hyd-canvas svg{display:block;width:100%;height:auto}

      /* SVG Animationen & Styling */
      @keyframes flowFwd{to{stroke-dashoffset:-28}}
      @keyframes flowRev{to{stroke-dashoffset:28}}
      @keyframes spinFan{to{transform:rotate(360deg)}}
      @keyframes wavePulse{0%,100%{opacity:.35;transform:translateY(0)}50%{opacity:.95;transform:translateY(-2px)}}
      .flow-fwd{stroke-dasharray:10 18;animation:flowFwd 1.1s linear infinite}
      .flow-rev{stroke-dasharray:10 18;animation:flowRev 1.1s linear infinite}
      .fan-spin{transform-origin:125px 158px;animation:spinFan var(--fan-dur,2s) linear infinite}
      .fan-stop{animation:none}
      .heat-wave-active{animation:wavePulse 2.1s ease-in-out infinite}
      .svg-click{cursor:pointer}
      .svg-click:hover rect{stroke:var(--accent);stroke-width:2}

      /* Controls */
      .sw-btn{border:1px solid var(--line);border-radius:10px;padding:9px 12px;text-align:left;background:var(--input-bg);display:flex;flex-direction:column;gap:3px;min-width:0}
      .sw-btn strong{font-size:13px;color:var(--text-strong);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .sw-btn span{font-size:12px;color:var(--muted)}
      .sw-btn[aria-pressed=true]{background:var(--sw-active-bg);border-color:var(--accent)}
      .sw-btn[aria-pressed=true] span{color:var(--accent);font-weight:700}

      .setpoint-box{display:flex;justify-content:space-between;align-items:center;gap:10px;background:var(--soft-2);border:1px solid var(--line);border-radius:10px;padding:8px 12px;margin-bottom:9px}
      .setpoint-box small{display:block;font-size:11.5px;color:var(--muted)}
      .big-temp{font-size:24px;font-weight:750;font-variant-numeric:tabular-nums;color:var(--text-strong);line-height:1.15}
      .big-temp span{font-size:14px;font-weight:500;color:var(--muted)}
      .stepper{display:flex;gap:6px}
      .stepper button{width:34px;height:34px;border-radius:8px;background:var(--stepper-bg);font-size:18px;font-weight:700;color:var(--text-strong);transition:background-color .15s}
      .stepper button:hover:not(:disabled){background:var(--stepper-hover)}
      .field{display:flex;flex-direction:column;gap:4px;font-size:12.5px;color:var(--muted);margin-bottom:8px}
      .field select,.field input{width:100%;padding:7px 10px;border:1px solid var(--line);border-radius:9px;background:var(--input-bg);font-size:13.5px;color:var(--text-strong)}
      .field select option{background:var(--box-bg);color:var(--text-strong)}
      .fields-2{display:grid;grid-template-columns:1fr 1fr;gap:9px}
      details{margin-top:6px}
      summary{font-size:12.5px;color:var(--muted);cursor:pointer;padding:3px 0}

      /* LPC-Box volle Breite unterhalb des Grids */
      .lpc-box{margin-top:12px}
      .lpc-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:end}
      .lpc-grid.single{grid-template-columns:1fr}
      .lpc-label-btn{display:inline-flex;align-items:center;gap:5px;padding:0;font-size:12.5px;color:var(--muted);text-align:left}
      .lpc-label-btn:hover{color:var(--accent)}

      /* Tab 2: Kältekreislauf */
      .refrig-wrap{border:1px solid var(--line-strong);border-radius:14px;background:linear-gradient(180deg,var(--canvas-top),var(--canvas-bot));padding:14px}
      .refrig-head{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px}
      .refrig-head h3{margin:0;font-size:15px;color:var(--text-strong)}
      .refrig-mob-extra{display:none;grid-template-columns:repeat(auto-fit,minmax(95px,1fr));gap:8px;margin-bottom:10px}
      .refrig-body{display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:12px;align-items:stretch}
      .refrig-body.no-stack{grid-template-columns:1fr}
      .refrig-svg-box{background:var(--svg-card);border:1px solid var(--line-canvas);border-radius:12px;padding:8px;overflow:hidden;display:flex;align-items:center}
      .refrig-svg-box svg.refrig-desktop{display:block;width:100%;height:auto}
      .refrig-svg-box svg.refrig-mobile{display:none;width:100%;height:auto}
      .press-stack{display:flex;flex-direction:column;justify-content:space-between;gap:7px}
      .press-card{display:flex;align-items:center;gap:10px;background:var(--svg-card);border:1px solid var(--line-canvas);border-radius:11px;padding:8px 11px;text-align:left;width:100%;flex:1}
      .press-dot{width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex:none}
      .press-dot i{width:10px;height:10px;border-radius:50%;display:block}
      .press-card small{display:block;font-size:11.5px;color:var(--muted);margin-bottom:1px}
      .press-card strong{font-size:15px;font-weight:750;color:var(--text-strong)}
      .metric-tile{border:1px solid var(--line);border-radius:11px;padding:9px 11px;background:var(--svg-card);text-align:left}
      .metric-tile small{display:block;font-size:12px;font-weight:500;color:var(--muted);margin-bottom:4px}
      .metric-tile strong{font-size:16px;font-weight:750;font-variant-numeric:tabular-nums;color:var(--text-strong)}

      @container (max-width: 900px){
        .hyd-grid,.refrig-body{grid-template-columns:1fr}
        .press-stack{display:grid;grid-template-columns:repeat(2,1fr)}
      }
      @container (max-width: 620px){
        ha-card{padding:10px}
        .lpc-grid{grid-template-columns:1fr}
        .refrig-svg-box svg.refrig-desktop{display:none}
        .refrig-svg-box svg.refrig-mobile{display:block}
        .refrig-mob-extra.has-items{display:grid}
        .press-stack{grid-template-columns:1fr}
      }
    </style>

    <ha-card>
      <div class="topbar">
        <div class="title-wrap">
          <div class="badges">
            <button class="badge click" id="badge-main" data-info="state_enum"><span class="dot"></span><span id="badge-main-txt">—</span></button>
            <button class="badge sub click" id="badge-sub" data-info="state_text">—</button>
            <span class="badge time-pill" id="badge-time" title="Dauer seit letztem Zustandswechsel">⏱ —</span>
          </div>
          <h2 class="title" id="card-title">Wärmepumpe · Hydraulik &amp; Steuerung</h2>
        </div>
        <div class="header-pills">
          <button class="hpill click" id="pill-out" data-info="outdoor"><small id="pill-out-lbl">Außen</small><strong id="h-out">—</strong></button>
          <button class="hpill click" id="pill-maint" data-info="maintenance"><small>Wartung</small><strong id="h-maint">—</strong></button>
          <button class="hpill click" id="pill-icing" data-info="icing"><small>Vereisungsrisiko</small><strong id="h-icing">—</strong></button>
        </div>
      </div>

      <div class="tabs">
        <button class="tab active" data-tab="hydraulik">Hydraulik &amp; Steuerung</button>
        <button class="tab" data-tab="kaelte">Kältekreislauf</button>
      </div>

      <!-- TAB 1: HYDRAULIK & STEUERUNG -->
      <div id="pane-hydraulik">
        <div class="hyd-grid">
          <div class="left-col">
            <div class="hyd-canvas">
              <svg viewBox="0 0 880 495" role="img" aria-label="Hydraulikschema">
                <defs>
                  <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse">
                    <circle cx="2" cy="2" r="0.9" fill="var(--svg-dot)"/>
                  </pattern>
                </defs>
                <rect width="880" height="495" fill="url(#dots)"/>

                <!-- Leitungen -->
                <g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="10">
                  <path id="p-a" d="M236 155 H465" stroke="var(--pipe-idle)"/>
                  <path id="p-a-f" d="M236 155 H465" stroke="var(--pipe-flow)" stroke-width="3.5" opacity="0"/>
                  <path id="p-b" d="M465 155 V110 Q465 98 477 98 H595" stroke="var(--pipe-idle)"/>
                  <path id="p-b-f" d="M465 155 V110 Q465 98 477 98 H595" stroke="var(--pipe-flow)" stroke-width="3.5" opacity="0"/>
                  <g id="svg-ww-pipes-top">
                    <path id="p-c" d="M465 155 V295 Q465 307 477 307 H595" stroke="var(--pipe-idle)"/>
                    <path id="p-c-f" d="M465 155 V295 Q465 307 477 307 H595" stroke="var(--pipe-flow)" stroke-width="3.5" opacity="0"/>
                  </g>
                  <path id="p-d" d="M760 155 H795 Q807 155 807 167 V428 Q807 440 795 440 H507 Q495 440 495 428 V385" stroke="var(--pipe-idle)"/>
                  <path id="p-d-f" d="M760 155 H795 Q807 155 807 167 V428 Q807 440 795 440 H507 Q495 440 495 428 V385" stroke="var(--pipe-flow)" stroke-width="3.5" opacity="0"/>
                  <g id="svg-ww-pipes-bot">
                    <path id="p-e" d="M595 385 H495" stroke="var(--pipe-idle)"/>
                    <path id="p-e-f" d="M595 385 H495" stroke="var(--pipe-flow)" stroke-width="3.5" opacity="0"/>
                  </g>
                  <path id="p-f" d="M495 385 V367 Q495 355 483 355 H236" stroke="var(--pipe-idle)"/>
                  <path id="p-f-f" d="M495 385 V367 Q495 355 483 355 H236" stroke="var(--pipe-flow)" stroke-width="3.5" opacity="0"/>
                </g>
                <circle id="rl-tee" cx="495" cy="385" r="7" fill="var(--pipe-cold)" stroke="var(--tee-stroke)" stroke-width="2"/>

                <!-- Abtauen heute & Abtau-Wärme -->
                <g id="svg-defrost-box" class="svg-click" data-info="state_enum">
                  <rect id="defrost-bg" x="366" y="22" width="214" height="58" rx="11" fill="var(--svg-card)" stroke="var(--line-strong)"/>
                  <line id="defrost-div" x1="473" y1="32" x2="473" y2="70" stroke="var(--line)" stroke-width="1.2"/>
                  <text id="s-defrost-cnt-lbl" x="419" y="42" text-anchor="middle" font-size="11" fill="var(--muted-2)">Abtauen heute</text>
                  <text id="s-defrost-cnt" x="419" y="64" text-anchor="middle" font-size="14.5" font-weight="700" fill="var(--text-strong)">—</text>
                  <g id="defrost-kwh-grp">
                    <text x="527" y="42" text-anchor="middle" font-size="11" fill="var(--muted-2)">Abtau-Wärme</text>
                    <text id="s-defrost-kwh" x="527" y="64" text-anchor="middle" font-size="14.5" font-weight="700" fill="var(--blue)">—</text>
                  </g>
                </g>

                <!-- Pumpe & 3-Wege-Ventil -->
                <g transform="translate(385 155)">
                  <circle r="18" fill="var(--svg-card)" stroke="var(--svg-stroke)" stroke-width="2.5"/>
                  <path d="M-6 -9 L10 0 L-6 9 Z" fill="var(--svg-stroke)"/>
                </g>
                <g id="svg-valve-group">
                  <g transform="translate(465 155)">
                    <circle r="20" fill="var(--svg-card)" stroke="var(--svg-stroke)" stroke-width="2.5"/>
                    <path id="valve-tri" d="M0 -10 L9 7 L-9 7 Z" fill="var(--svg-rib)"/>
                  </g>
                  <text x="530" y="159" text-anchor="middle" font-size="12" font-weight="600" fill="var(--muted)">3-Wege-Ventil</text>
                </g>

                <!-- Außeneinheit -->
                <rect x="20" y="24" width="216" height="446" rx="14" fill="var(--svg-card)" stroke="var(--line-strong)" stroke-width="1.6"/>
                <text x="34" y="48" font-size="15.5" font-weight="700" fill="var(--text-strong)">Außeneinheit</text>
                <text id="svg-unit-name" x="34" y="65" font-size="11.5" fill="var(--muted-2)">Wärmepumpe</text>
                <circle cx="125" cy="158" r="60" fill="var(--svg-tile)" stroke="var(--svg-stroke)" stroke-width="2"/>
                <circle cx="125" cy="158" r="48" fill="none" stroke="var(--line-canvas)" stroke-dasharray="5 4"/>
                <g id="fan-blades" class="fan-stop">
                  <path d="M125 158 C108 143 112 108 134 113 C152 118 145 141 125 158Z" fill="var(--svg-fan)"/>
                  <path d="M125 158 C108 143 112 108 134 113 C152 118 145 141 125 158Z" fill="var(--svg-fan)" transform="rotate(120 125 158)"/>
                  <path d="M125 158 C108 143 112 108 134 113 C152 118 145 141 125 158Z" fill="var(--svg-fan)" transform="rotate(240 125 158)"/>
                  <circle cx="125" cy="158" r="13" fill="var(--svg-fan-hub)" stroke="var(--svg-stroke)" stroke-width="1.5"/>
                </g>

                <!-- Dynamisch gestapelte Datenzeilen in der Außeneinheit -->
                <g id="row-mod" class="svg-click" data-info="modulation">
                  <rect x="32" y="0" width="192" height="28" rx="7" fill="var(--svg-tile)" stroke="var(--line)"/>
                  <text x="42" y="18" font-size="12" fill="var(--muted)">Modulation</text>
                  <text id="s-mod" x="214" y="18" text-anchor="end" font-size="13.5" font-weight="700" fill="var(--text-strong)">—</text>
                </g>
                <g id="row-fan" class="svg-click" data-info="fan">
                  <rect x="32" y="0" width="192" height="28" rx="7" fill="var(--svg-tile)" stroke="var(--line)"/>
                  <text x="42" y="18" font-size="12" fill="var(--muted)">Lüfter</text>
                  <text id="s-fan" x="214" y="18" text-anchor="end" font-size="12.5" font-weight="700" fill="var(--text-strong)">—</text>
                </g>
                <g id="row-el" class="svg-click" data-info="electrical_power">
                  <rect x="32" y="0" width="192" height="28" rx="7" fill="var(--svg-tile)" stroke="var(--line)"/>
                  <text x="42" y="18" font-size="12" fill="var(--muted)">El. Leistung</text>
                  <text id="s-el" x="214" y="18" text-anchor="end" font-size="13" font-weight="700" fill="var(--orange)">—</text>
                </g>
                <g id="row-heat-cop">
                  <g class="svg-click" data-info="heat_power">
                    <rect id="rect-heat" x="32" y="0" width="93" height="34" rx="7" fill="var(--svg-heat-bg)" stroke="var(--line-canvas)"/>
                    <text id="s-heat-lbl" x="78" y="13" text-anchor="middle" font-size="10" fill="var(--muted)">Wärme</text>
                    <text id="s-heat" x="78" y="28" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--text-strong)">—</text>
                  </g>
                  <g id="grp-cop" class="svg-click" data-info="heat_power">
                    <rect x="131" y="0" width="93" height="34" rx="7" fill="var(--b-teal-bg)" stroke="var(--b-teal-bd)"/>
                    <text x="177" y="13" text-anchor="middle" font-size="10" fill="var(--teal)">COP</text>
                    <text id="s-cop" x="177" y="28" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--teal)">—</text>
                  </g>
                </g>
                <g id="row-press" class="svg-click" data-info="pressure">
                  <rect x="32" y="0" width="192" height="38" rx="8" fill="var(--svg-tile)" stroke="var(--line)"/>
                  <text x="42" y="23" font-size="12" fill="var(--muted)">Anlagendruck</text>
                  <text id="s-press" x="214" y="24" text-anchor="end" font-size="14" font-weight="700" fill="var(--text-strong)">—</text>
                </g>
                <g id="row-flow" class="svg-click" data-info="flow_rate">
                  <rect x="32" y="0" width="192" height="38" rx="8" fill="var(--svg-tile)" stroke="var(--line)"/>
                  <text x="42" y="23" font-size="12" fill="var(--muted)">Durchfluss</text>
                  <text id="s-flow" x="214" y="24" text-anchor="end" font-size="14" font-weight="700" fill="var(--text-strong)">—</text>
                </g>

                <!-- VL SOLL / VL IST / RL IST / Spreizung -->
                <g id="svg-vl-soll" class="svg-click" data-info="flow_target">
                  <rect x="252" y="74" width="100" height="54" rx="10" fill="var(--svg-card)" stroke="var(--line-strong)"/>
                  <text x="302" y="95" text-anchor="middle" font-size="11" fill="var(--muted-2)">VL SOLL</text>
                  <text id="s-vl-soll" x="302" y="117" text-anchor="middle" font-size="16" font-weight="700" fill="var(--orange)">—</text>
                </g>
                <g id="svg-vl-ist" class="svg-click" data-info="flow_actual">
                  <rect x="252" y="182" width="100" height="54" rx="10" fill="var(--svg-card)" stroke="var(--line-strong)"/>
                  <text x="302" y="203" text-anchor="middle" font-size="11" fill="var(--muted-2)">VL IST</text>
                  <text id="s-vl-ist" x="302" y="225" text-anchor="middle" font-size="16" font-weight="700" fill="var(--orange)">—</text>
                </g>
                <g id="svg-rl-ist" class="svg-click" data-info="return_actual">
                  <rect x="252" y="282" width="100" height="54" rx="10" fill="var(--svg-card)" stroke="var(--line-strong)"/>
                  <text x="302" y="303" text-anchor="middle" font-size="11" fill="var(--muted-2)">RL IST</text>
                  <text id="s-rl-ist" x="302" y="325" text-anchor="middle" font-size="16" font-weight="700" fill="var(--blue)">—</text>
                </g>
                <line id="svg-delta-line" x1="408" y1="168" x2="408" y2="342" stroke="var(--muted-2)" stroke-dasharray="4 4"/>
                <g id="svg-delta" class="svg-click" data-info="delta">
                  <rect x="364" y="232" width="88" height="50" rx="10" fill="var(--svg-card)" stroke="var(--line-strong)"/>
                  <text x="408" y="252" text-anchor="middle" font-size="11" fill="var(--muted-2)">Spreizung</text>
                  <text id="s-delta" x="408" y="272" text-anchor="middle" font-size="15" font-weight="700" fill="var(--text-strong)">—</text>
                </g>

                <!-- Energieintegral -->
                <g id="svg-integral" class="svg-click" data-info="integral">
                  <rect x="258" y="392" width="212" height="76" rx="11" fill="var(--svg-card)" stroke="var(--line-strong)"/>
                  <text x="272" y="413" font-size="12" fill="var(--muted)">Energieintegral</text>
                  <text id="s-int" x="456" y="415" text-anchor="end" font-size="16" font-weight="700" fill="var(--text-strong)">—</text>
                  <rect x="272" y="428" width="184" height="8" rx="4" fill="var(--svg-bar-track)"/>
                  <rect id="s-int-bar" x="456" y="428" width="0" height="8" rx="4" fill="var(--blue)"/>
                  <text x="272" y="454" font-size="10" fill="var(--muted-2)">-180°</text>
                  <text x="364" y="454" text-anchor="middle" font-size="10" fill="var(--muted-2)">-90°</text>
                  <text x="456" y="454" text-anchor="end" font-size="10" fill="var(--muted-2)">0°</text>
                </g>

                <!-- Heizkreis (Heizkörper / FBH / Kombi) -->
                <rect id="hk-box" x="595" y="48" width="165" height="145" rx="14" fill="var(--svg-card)" stroke="var(--line-strong)" stroke-width="2"/>
                <text id="hk-title-txt" x="677" y="74" text-anchor="middle" font-size="14.5" font-weight="700" fill="var(--text-strong)">Heizkörper</text>

                <!-- Variante 1: Heizkörper -->
                <g id="hk-graphic-radiator" class="hk-emitter" fill="none" stroke="var(--svg-rib)" stroke-width="2">
                  <line x1="607" y1="102" x2="742" y2="102" stroke-width="2.5" stroke-linecap="round"/>
                  <line x1="607" y1="162" x2="742" y2="162" stroke-width="2.5" stroke-linecap="round"/>
                  <rect x="615" y="90" width="12" height="84" rx="4" fill="var(--svg-tile)"/>
                  <rect x="637" y="90" width="12" height="84" rx="4" fill="var(--svg-tile)"/>
                  <rect x="659" y="90" width="12" height="84" rx="4" fill="var(--svg-tile)"/>
                  <rect x="681" y="90" width="12" height="84" rx="4" fill="var(--svg-tile)"/>
                  <rect x="703" y="90" width="12" height="84" rx="4" fill="var(--svg-tile)"/>
                  <rect x="725" y="90" width="12" height="84" rx="4" fill="var(--svg-tile)"/>
                </g>

                <!-- Variante 2: Fußbodenheizung (FBH) -->
                <g id="hk-graphic-floor" style="display:none">
                  <g class="fbh-waves" fill="none" stroke="var(--svg-rib)" stroke-width="2" stroke-linecap="round" opacity="0.45">
                    <path d="M640 106 Q635 99 640 92 Q645 86 640 81"/>
                    <path d="M677 106 Q672 99 677 92 Q682 86 677 81"/>
                    <path d="M714 106 Q709 99 714 92 Q719 86 714 81"/>
                  </g>
                  <rect x="612" y="164" width="130" height="14" rx="4" fill="var(--svg-floor-slab)" stroke="var(--line-strong)" stroke-width="1.2"/>
                  <path class="hk-emitter" d="M618 156 H734 A6.5 6.5 0 0 0 734 143 H622 A6.5 6.5 0 0 1 622 130 H734 A6.5 6.5 0 0 0 734 117 H618" fill="none" stroke="var(--svg-rib)" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
                </g>

                <!-- Variante 3: HK & FBH Kombi -->
                <g id="hk-graphic-both" style="display:none">
                  <g class="hk-emitter" fill="none" stroke="var(--svg-rib)" stroke-width="1.9">
                    <line x1="609" y1="106" x2="668" y2="106" stroke-width="2.2" stroke-linecap="round"/>
                    <line x1="609" y1="160" x2="668" y2="160" stroke-width="2.2" stroke-linecap="round"/>
                    <rect x="614" y="94" width="10" height="78" rx="3.5" fill="var(--svg-tile)"/>
                    <rect x="633" y="94" width="10" height="78" rx="3.5" fill="var(--svg-tile)"/>
                    <rect x="652" y="94" width="10" height="78" rx="3.5" fill="var(--svg-tile)"/>
                  </g>
                  <line x1="677" y1="90" x2="677" y2="176" stroke="var(--line)" stroke-width="1.2" stroke-dasharray="3 3"/>
                  <g class="fbh-waves" fill="none" stroke="var(--svg-rib)" stroke-width="1.8" stroke-linecap="round" opacity="0.45">
                    <path d="M701 108 Q697 102 701 96 Q705 91 701 86"/>
                    <path d="M726 108 Q722 102 726 96 Q730 91 726 86"/>
                  </g>
                  <rect x="685" y="164" width="60" height="12" rx="3.5" fill="var(--svg-floor-slab)" stroke="var(--line-strong)" stroke-width="1"/>
                  <path class="hk-emitter" d="M688 156 H741 A6 6 0 0 0 741 144 H691 A6 6 0 0 1 691 132 H741 A6 6 0 0 0 741 120 H688" fill="none" stroke="var(--svg-rib)" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
                </g>

                <!-- WW-Speicher -->
                <g id="svg-ww-group">
                  <rect id="ww-box" x="595" y="228" width="165" height="184" rx="18" fill="var(--svg-tile)" stroke="var(--line-strong)" stroke-width="2"/>
                  <text x="677" y="254" text-anchor="middle" font-size="15" font-weight="700" fill="var(--text-strong)">WW-Speicher</text>
                  <path id="ww-coil" d="M595 307 H638 A7.8 7.8 0 0 1 638 322.6 H614 A7.8 7.8 0 0 0 614 338.2 H638 A7.8 7.8 0 0 1 638 353.8 H614 A7.8 7.8 0 0 0 614 369.4 H638 A7.8 7.8 0 0 1 638 385 H595" fill="none" stroke="var(--muted)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
                  <g id="svg-ww-ist" class="svg-click" data-info="ww_actual">
                    <rect x="662" y="274" width="86" height="52" rx="9" fill="var(--svg-card)" stroke="var(--line-canvas)"/>
                    <text x="705" y="294" text-anchor="middle" font-size="11" fill="var(--muted-2)">WW IST</text>
                    <text id="s-ww-ist" x="705" y="316" text-anchor="middle" font-size="15" font-weight="700" fill="var(--blue)">—</text>
                  </g>
                  <g id="svg-ww-soll" class="svg-click" data-info="ww_target">
                    <rect x="662" y="336" width="86" height="52" rx="9" fill="var(--svg-card)" stroke="var(--line-canvas)"/>
                    <text x="705" y="356" text-anchor="middle" font-size="11" fill="var(--muted-2)">WW SOLL ✎</text>
                    <text id="s-ww-soll" x="705" y="378" text-anchor="middle" font-size="15" font-weight="700" fill="var(--orange)">—</text>
                  </g>
                </g>
              </svg>
            </div>
          </div>

          <div class="right-col">
            <div class="box" id="box-heizen">
              <div class="box-head"><h3>Heizen</h3><span id="hk-badge" class="click" data-info="heat_curve">Heizkurve —</span></div>
              <div class="setpoint-box" id="heizen-setpoint">
                <div class="click" data-info="climate"><small>Raum SOLL</small><div class="big-temp" id="room-soll">—<span> °C</span></div></div>
                <div class="stepper" id="heizen-stepper">
                  <button data-cstep="climate:-1">−</button>
                  <button data-cstep="climate:1">+</button>
                </div>
              </div>
              <label class="field" id="heizen-mode-field">Betriebsart Raumheizung<select id="sel-climate" data-select="climate"></select></label>
              <details id="heizen-details">
                <summary>Heizkurve &amp; Temperaturgrenzen</summary>
                <div class="fields-2" style="margin-top:8px">
                  <label class="field" id="fld-heat_curve"><span class="click" data-info="heat_curve">Heizkurve</span><input type="number" step="0.05" data-num="heat_curve"></label>
                  <label class="field" id="fld-cutoff"><span class="click" data-info="cutoff">Abschalttemp.</span><input type="number" step="0.5" data-num="cutoff"></label>
                  <label class="field" id="fld-flow_min"><span class="click" data-info="flow_min">VL min.</span><input type="number" step="0.5" data-num="flow_min"></label>
                  <label class="field" id="fld-flow_max"><span class="click" data-info="flow_max">VL max.</span><input type="number" step="0.5" data-num="flow_max"></label>
                </div>
              </details>
            </div>

            <div class="box" id="box-ww">
              <div class="box-head"><h3>Warmwasser</h3><span id="ww-ist-lbl" class="click" data-info="ww_actual">WW IST —</span></div>
              <div class="setpoint-box" id="ww-setpoint">
                <div class="click" data-info="ww_target"><small>WW SOLL</small><div class="big-temp" id="ww-soll-big">—<span> °C</span></div></div>
                <div class="stepper" id="ww-stepper">
                  <button data-nstep="ww_target:-1">−</button>
                  <button data-nstep="ww_target:1">+</button>
                </div>
              </div>
              <label class="field" id="fld-ww-dev" style="margin-bottom:0">Betriebsart WW<select id="sel-ww-dev" data-select="ww_device"></select></label>
            </div>
          </div>
        </div>

        <!-- LPC-Leistungsbegrenzung volle Breite direkt unterhalb -->
        <div class="box lpc-box" id="box-lpc">
          <div class="box-head">
            <h3>Begrenzung (LPC)</h3>
            <button class="lpc-label-btn" id="lpc-hdr-btn" data-info="lpc_limit" title="Verlauf &amp; Details öffnen">Leistungslimit ↗</button>
          </div>
          <div class="lpc-grid">
            <div class="field" id="lpc-limit-wrap" style="margin-bottom:0">
              <button class="lpc-label-btn" data-info="lpc_limit">LPC Limit (W) – Verlauf öffnen</button>
              <input type="number" step="50" data-num="lpc_limit">
            </div>
            <button class="sw-btn click" id="lpc-toggle-btn" data-toggle="lpc" style="min-height:46px">
              <strong>LPC aktiv</strong>
              <span id="sw-lpc">—</span>
            </button>
          </div>
        </div>
      </div>

      <!-- TAB 2: KÄLTEKREISLAUF -->
      <div id="pane-kaelte" hidden>
        <div class="refrig-wrap">
          <div class="refrig-head">
            <h3>❄ Kältemittelkreis – Live-Messpunkte</h3>
            <span class="badge" id="r290-badge">R290</span>
          </div>

          <div class="refrig-mob-extra">
            <button class="metric-tile click" id="mob-evap" data-info="evap_temp"><small>Verdampfung</small><strong class="rf-evap" style="color:var(--blue)">—</strong></button>
            <button class="metric-tile click" id="mob-cond" data-info="cond_temp"><small>Kondensation</small><strong class="rf-cond" style="color:var(--orange)">—</strong></button>
            <button class="metric-tile click" id="mob-4way" data-info="four_way_cycles"><small>4-Wege-Ventil</small><strong class="rf-4way">—</strong></button>
          </div>

          <div class="refrig-body">
            <div class="refrig-svg-box">
              <svg class="refrig-desktop" viewBox="0 0 820 270" role="img" aria-label="Kältekreislauf Desktop">
                <defs>
                  <linearGradient id="g-hot" gradientUnits="userSpaceOnUse" x1="305" y1="155" x2="430" y2="155">
                    <stop offset="0%" stop-color="#e53935"/><stop offset="100%" stop-color="#fb8c00"/>
                  </linearGradient>
                  <linearGradient id="g-ret" gradientUnits="userSpaceOnUse" x1="765" y1="230" x2="120" y2="230">
                    <stop offset="0%" stop-color="#fb8c00"/><stop offset="65%" stop-color="#29b6f6"/><stop offset="100%" stop-color="#0277bd"/>
                  </linearGradient>
                </defs>
                <g fill="none" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M120 155 H245" stroke="#29b6f6"/>
                  <path class="rf-flow" d="M120 155 H245" stroke="var(--pipe-flow)" stroke-width="2.5"/>
                  <path d="M305 155 H430" stroke="url(#g-hot)"/>
                  <path class="rf-flow" d="M305 155 H430" stroke="var(--pipe-flow)" stroke-width="2.5"/>
                  <path d="M510 155 H562" stroke="#fb8c00"/>
                  <path class="rf-flow" d="M510 155 H562" stroke="var(--pipe-flow)" stroke-width="2.5"/>
                  <path d="M598 155 H765 Q775 155 775 165 V220 Q775 230 765 230 H165 Q155 230 155 220 V200 Q155 190 145 190 H120" stroke="url(#g-ret)"/>
                  <path class="rf-flow" d="M598 155 H765 Q775 155 775 165 V220 Q775 230 765 230 H165 Q155 230 155 220 V200 Q155 190 145 190 H120" stroke="var(--pipe-flow)" stroke-width="2.5"/>
                </g>
                <g transform="translate(45 110)">
                  <rect width="75" height="90" rx="10" fill="var(--svg-card)" stroke="var(--svg-stroke)" stroke-width="2.2"/>
                  <circle cx="34" cy="45" r="24" fill="var(--svg-heat-bg)" stroke="var(--svg-stroke)" stroke-width="1.8"/>
                  <circle cx="34" cy="45" r="5" fill="var(--svg-stroke)"/>
                  <text x="37" y="109" text-anchor="middle" font-size="13" font-weight="700" fill="var(--text-strong)">Verdampfer</text>
                </g>
                <g transform="translate(245 115)">
                  <rect width="60" height="80" rx="14" fill="var(--svg-heat-bg)" stroke="var(--svg-stroke)" stroke-width="2.2"/>
                  <line x1="14" y1="30" x2="46" y2="30" stroke="var(--muted-2)" stroke-width="2"/>
                  <line x1="14" y1="45" x2="46" y2="45" stroke="var(--muted-2)" stroke-width="2"/>
                  <line x1="14" y1="60" x2="46" y2="60" stroke="var(--muted-2)" stroke-width="2"/>
                  <text x="30" y="99" text-anchor="middle" font-size="13" font-weight="700" fill="var(--text-strong)">Verdichter</text>
                </g>
                <g transform="translate(430 112)">
                  <rect width="80" height="86" rx="10" fill="var(--svg-card)" stroke="var(--svg-stroke)" stroke-width="2.2"/>
                  <path d="M12 22 H68 V36 H12 V50 H68 V64 H12" fill="none" stroke="#e53935" stroke-width="3" stroke-linecap="round"/>
                  <text x="40" y="105" text-anchor="middle" font-size="13" font-weight="700" fill="var(--text-strong)">Verflüssiger</text>
                </g>
                <g transform="translate(580 155)">
                  <circle r="18" fill="var(--svg-card)" stroke="var(--svg-stroke)" stroke-width="2.2"/>
                  <path d="M-9 -7 L0 0 L-9 7 Z M9 -7 L0 0 L9 7 Z" fill="var(--svg-stroke)"/>
                  <text x="0" y="-26" text-anchor="middle" font-size="13" font-weight="700" fill="var(--text-strong)">EEV</text>
                </g>
                <g class="svg-click" data-info="air_inlet" data-ksvg="air_inlet"><rect x="14" y="16" width="116" height="52" rx="9" fill="var(--svg-tile)" stroke="var(--line-strong)"/><text x="72" y="35" text-anchor="middle" font-size="11.5" fill="var(--muted)">Lufteintritt</text><text class="rf-air" x="72" y="56" text-anchor="middle" font-size="15" font-weight="700" fill="var(--blue)">—</text></g>
                <g class="svg-click" data-info="evap_temp" data-ksvg="evap_temp"><rect x="142" y="16" width="116" height="52" rx="9" fill="var(--svg-tile)" stroke="var(--line-strong)"/><text x="200" y="35" text-anchor="middle" font-size="11.5" fill="var(--muted)">Verdampfung</text><text class="rf-evap" x="200" y="56" text-anchor="middle" font-size="15" font-weight="700" fill="var(--blue)">—</text></g>
                <g class="svg-click" data-info="suction_temp" data-ksvg="suction_temp"><rect x="270" y="16" width="120" height="52" rx="9" fill="var(--svg-tile)" stroke="var(--line-strong)"/><text x="330" y="35" text-anchor="middle" font-size="11.5" fill="var(--muted)">Sauggas</text><text class="rf-suc" x="330" y="56" text-anchor="middle" font-size="15" font-weight="700" fill="var(--blue)">—</text></g>
                <g class="svg-click" data-info="hot_gas_temp" data-ksvg="hot_gas_temp"><rect x="402" y="16" width="120" height="52" rx="9" fill="var(--svg-tile)" stroke="var(--line-strong)"/><text x="462" y="35" text-anchor="middle" font-size="11.5" fill="var(--muted)">Heißgas</text><text class="rf-hot" x="462" y="56" text-anchor="middle" font-size="15" font-weight="700" fill="var(--red)">—</text></g>
                <g class="svg-click" data-info="cond_temp" data-ksvg="cond_temp"><rect x="534" y="16" width="124" height="52" rx="9" fill="var(--svg-tile)" stroke="var(--line-strong)"/><text x="596" y="35" text-anchor="middle" font-size="11.5" fill="var(--muted)">Kondensation</text><text class="rf-cond" x="596" y="56" text-anchor="middle" font-size="15" font-weight="700" fill="var(--orange)">—</text></g>
                <g class="svg-click" data-info="eev_outlet_temp" data-ksvg="eev_outlet_temp"><rect x="670" y="16" width="136" height="52" rx="9" fill="var(--svg-tile)" stroke="var(--line-strong)"/><text x="738" y="35" text-anchor="middle" font-size="11.5" fill="var(--muted)">EEV-Ausgang</text><text class="rf-eevt" x="738" y="56" text-anchor="middle" font-size="15" font-weight="700" fill="var(--orange)">—</text></g>
                <g class="svg-click" data-info="eev_steps" data-ksvg="eev_steps"><rect x="526" y="182" width="104" height="40" rx="8" fill="var(--svg-tile)" stroke="var(--line-strong)"/><text x="578" y="198" text-anchor="middle" font-size="11" fill="var(--muted)">EEV-Position</text><text class="rf-eevs" x="578" y="215" text-anchor="middle" font-size="14" font-weight="700" fill="var(--text-strong)">—</text></g>
                <g class="svg-click" data-info="four_way_cycles" data-ksvg="four_way_cycles"><rect x="640" y="182" width="120" height="40" rx="8" fill="var(--svg-tile)" stroke="var(--line-strong)"/><text x="700" y="198" text-anchor="middle" font-size="11" fill="var(--muted)">4-Wege-Ventil</text><text class="rf-4way" x="700" y="215" text-anchor="middle" font-size="14" font-weight="700" fill="var(--text-strong)">—</text></g>
              </svg>

              <svg class="refrig-mobile" viewBox="0 0 360 360" role="img" aria-label="Kältekreislauf Mobil">
                <g fill="none" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M110 130 H245" stroke="#29b6f6"/>
                  <path class="rf-flow" d="M110 130 H245" stroke="var(--pipe-flow)" stroke-width="2"/>
                  <path d="M295 130 H322 Q330 130 330 138 V232 Q330 240 322 240 H295" stroke="#e53935"/>
                  <path class="rf-flow" d="M295 130 H322 Q330 130 330 138 V232 Q330 240 322 240 H295" stroke="var(--pipe-flow)" stroke-width="2"/>
                  <path d="M225 240 H78 Q70 240 70 232 V170" stroke="#fb8c00"/>
                  <path class="rf-flow" d="M225 240 H78 Q70 240 70 232 V170" stroke="var(--pipe-flow)" stroke-width="2"/>
                </g>
                <rect x="35" y="95" width="75" height="75" rx="10" fill="var(--svg-card)" stroke="var(--svg-stroke)" stroke-width="2"/>
                <circle cx="72" cy="132" r="20" fill="var(--svg-heat-bg)" stroke="var(--svg-stroke)" stroke-width="1.5"/>
                <text x="72" y="88" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text-strong)">Verdampfer</text>
                <rect x="245" y="98" width="50" height="66" rx="12" fill="var(--svg-heat-bg)" stroke="var(--svg-stroke)" stroke-width="2"/>
                <text x="270" y="88" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text-strong)">Verdichter</text>
                <rect x="225" y="205" width="70" height="70" rx="10" fill="var(--svg-card)" stroke="var(--svg-stroke)" stroke-width="2"/>
                <path d="M236 222 H284 V234 H236 V246 H284 V258 H236" fill="none" stroke="#e53935" stroke-width="2.5"/>
                <text x="260" y="198" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text-strong)">Verflüssiger</text>
                <circle cx="145" cy="240" r="16" fill="var(--svg-card)" stroke="var(--svg-stroke)" stroke-width="2"/>
                <text x="145" y="218" text-anchor="middle" font-size="12" font-weight="700" fill="var(--text-strong)">EEV</text>
                <g class="svg-click" data-info="air_inlet" data-ksvg="air_inlet"><rect x="12" y="12" width="155" height="48" rx="9" fill="var(--svg-tile)" stroke="var(--line-strong)"/><text x="90" y="29" text-anchor="middle" font-size="11.5" fill="var(--muted)">Lufteintritt</text><text class="rf-air" x="90" y="49" text-anchor="middle" font-size="15" font-weight="700" fill="var(--blue)">—</text></g>
                <g class="svg-click" data-info="suction_temp" data-ksvg="suction_temp"><rect x="190" y="12" width="158" height="48" rx="9" fill="var(--svg-tile)" stroke="var(--line-strong)"/><text x="269" y="29" text-anchor="middle" font-size="11.5" fill="var(--muted)">Sauggas</text><text class="rf-suc" x="269" y="49" text-anchor="middle" font-size="15" font-weight="700" fill="var(--blue)">—</text></g>
                <g class="svg-click" data-info="eev_outlet_temp" data-ksvg="eev_outlet_temp"><rect x="12" y="296" width="155" height="48" rx="9" fill="var(--svg-tile)" stroke="var(--line-strong)"/><text x="90" y="313" text-anchor="middle" font-size="11.5" fill="var(--muted)">EEV-Ausgang</text><text class="rf-eevt" x="90" y="333" text-anchor="middle" font-size="15" font-weight="700" fill="var(--orange)">—</text></g>
                <g class="svg-click" data-info="eev_steps" data-ksvg="eev_steps"><rect x="190" y="296" width="158" height="48" rx="9" fill="var(--svg-tile)" stroke="var(--line-strong)"/><text x="269" y="313" text-anchor="middle" font-size="11.5" fill="var(--muted)">EEV-Position</text><text class="rf-eevs" x="269" y="333" text-anchor="middle" font-size="15" font-weight="700" fill="var(--text-strong)">—</text></g>
              </svg>
            </div>

            <div class="press-stack">
              <button class="press-card click" id="pcard-hp" data-info="high_pressure">
                <span class="press-dot" style="background:var(--b-heat-bg)"><i style="background:var(--orange)"></i></span>
                <div><small>Hochdruck · Verflüssiger</small><strong id="rf-hp" style="color:var(--orange)">—</strong></div>
              </button>
              <button class="press-card click" id="pcard-lp" data-info="low_pressure">
                <span class="press-dot" style="background:var(--b-def-bg)"><i style="background:var(--blue)"></i></span>
                <div><small>Niederdruck · Verdampfer</small><strong id="rf-lp" style="color:var(--blue)">—</strong></div>
              </button>
              <button class="press-card click" id="pcard-evap-dt" data-info="evap_temp">
                <span class="press-dot" id="evap-dot" style="background:var(--b-def-bg)"><i id="evap-dot-i" style="background:var(--blue)"></i></span>
                <div><small>Verdampfer-Spreizung</small><strong id="d-evap-dt">—</strong></div>
              </button>
              <button class="press-card click" id="pcard-sh" data-info="superheat_actual">
                <span class="press-dot" style="background:var(--b-teal-bg)"><i style="background:var(--teal)"></i></span>
                <div><small>Überhitzung (Ist / Soll)</small><strong id="d-sh">—</strong></div>
              </button>
              <button class="press-card click" id="pcard-sc" data-info="subcooling_actual">
                <span class="press-dot" style="background:var(--b-stb-bg)"><i style="background:var(--muted)"></i></span>
                <div><small>Unterkühlung (Ist / Soll)</small><strong id="d-sc">—</strong></div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </ha-card>`;

    this._bindEvents();
  }

  _bindEvents() {
    const r = this.shadowRoot;
    r.addEventListener('click', (ev) => {
      const tab = ev.target.closest('[data-tab]');
      if (tab) {
        this._setTab(tab.dataset.tab);
        return;
      }

      const tog = ev.target.closest('[data-toggle]');
      if (tog) {
        const key = tog.dataset.toggle;
        const { id, state } = this._resolve(key);
        if (id && state) {
          const dom = id.split('.')[0];
          if (dom === 'switch' || dom === 'input_boolean') {
            this._call(dom, state.state === 'on' ? 'turn_off' : 'turn_on', { entity_id: id }, key);
          } else {
            this._more(key);
          }
        }
        return;
      }

      const cstep = ev.target.closest('[data-cstep]');
      if (cstep) {
        const [key, dirStr] = cstep.dataset.cstep.split(':');
        const { id, state } = this._resolve(key);
        if (!id || !state) return;
        const dom = id.split('.')[0];
        if (dom === 'climate') {
          const cur = Number(state?.attributes?.temperature);
          const step = Number(state?.attributes?.target_temp_step) || 0.5;
          if (Number.isFinite(cur)) {
            this._call('climate', 'set_temperature', { entity_id: id, temperature: Number((cur + Number(dirStr) * step).toFixed(1)) }, key);
          }
        } else if (dom === 'number' || dom === 'input_number') {
          const cur = Number(String(state?.state).replace(',', '.'));
          const step = Number(state?.attributes?.step) || 0.5;
          const min = Number(state?.attributes?.min);
          const max = Number(state?.attributes?.max);
          if (Number.isFinite(cur)) {
            let nextVal = Number((cur + Number(dirStr) * step).toFixed(1));
            if (Number.isFinite(min)) nextVal = Math.max(min, nextVal);
            if (Number.isFinite(max)) nextVal = Math.min(max, nextVal);
            this._call(dom, 'set_value', { entity_id: id, value: nextVal }, key);
          }
        }
        return;
      }

      const nstep = ev.target.closest('[data-nstep]');
      if (nstep) {
        const [key, dirStr] = nstep.dataset.nstep.split(':');
        const { id, state } = this._resolve(key);
        if (!id || !state) return;
        const dom = id.split('.')[0];
        if (dom !== 'number' && dom !== 'input_number') return;
        const cur = Number(String(state?.state).replace(',', '.'));
        const step = Number(state?.attributes?.step) || 0.5;
        const min = Number(state?.attributes?.min);
        const max = Number(state?.attributes?.max);
        if (Number.isFinite(cur)) {
          let nextVal = Number((cur + Number(dirStr) * step).toFixed(1));
          if (Number.isFinite(min)) nextVal = Math.max(min, nextVal);
          if (Number.isFinite(max)) nextVal = Math.min(max, nextVal);
          this._call(dom, 'set_value', { entity_id: id, value: nextVal }, key);
        }
        return;
      }

      const info = ev.target.closest('[data-info]');
      if (info) this._more(info.dataset.info);
    });

    r.addEventListener('change', (ev) => {
      const el = ev.target;
      if (el.dataset.select) {
        const key = el.dataset.select;
        const { id } = this._resolve(key);
        if (!id || !el.value) return;
        const dom = id.split('.')[0];
        if (dom === 'climate') this._call('climate', 'set_hvac_mode', { entity_id: id, hvac_mode: el.value }, key);
        else if (dom === 'water_heater') this._call('water_heater', 'set_operation_mode', { entity_id: id, operation_mode: el.value }, key);
        else if (dom === 'select' || dom === 'input_select') this._call(dom, 'select_option', { entity_id: id, option: el.value }, key);
      } else if (el.dataset.num) {
        const key = el.dataset.num;
        const { id } = this._resolve(key);
        const dom = id ? id.split('.')[0] : '';
        if ((dom === 'number' || dom === 'input_number') && Number.isFinite(Number(el.value))) {
          this._call(dom, 'set_value', { entity_id: id, value: Number(el.value) }, key);
        }
      }
    });
  }

  _fillSelect(sel, options, current) {
    if (!sel) return;
    const sig = JSON.stringify(options);
    if (sel.dataset.sig !== sig) {
      sel.replaceChildren();
      const map = { heat: 'Heizen', off: 'Aus', auto: 'Automatisch', cool: 'Kühlen', eco: 'Eco' };
      for (const opt of options) {
        const o = document.createElement('option');
        o.value = opt;
        o.textContent = map[opt] || opt;
        sel.append(o);
      }
      sel.dataset.sig = sig;
    }
    if (this.shadowRoot.activeElement !== sel && current) sel.value = current;
  }

  _paint() {
    if (!this._hass || !this.shadowRoot.querySelector('#card-title')) return;
    const r = this.shadowRoot;
    const set = (id, v) => { const el = r.querySelector(id); if (el) el.textContent = v; };

    set('#card-title', this._config.title || 'Wärmepumpe · Hydraulik & Steuerung');

    // Header
    const mode = this._mode();
    const enumInfo = this._resolve('state_enum');
    const rawEnum = (this._raw('state_enum') || '').toLowerCase();
    const mainBadge = r.querySelector('#badge-main');
    if (mainBadge) mainBadge.dataset.mode = mode;
    set('#badge-main-txt', ENUM_LABELS[rawEnum] || this._raw('state_enum') || 'Standby');
    set('#badge-sub', this._raw('state_text') || '—');

    const lastChg = enumInfo.state?.last_changed ? Date.parse(enumInfo.state.last_changed) : NaN;
    set('#badge-time', Number.isFinite(lastChg) ? `⏱ ${this._fmtDuration(Date.now() - lastChg)}` : '⏱ —');

    // Außen-Pill flexibel
    const hasOut = this._hasCfg('outdoor');
    const hasOutSm = this._hasCfg('outdoor_smooth');
    const outNow = this._num('outdoor');
    const outSm = this._num('outdoor_smooth');
    if (hasOut && hasOutSm) {
      set('#h-out', `${this._fmt(outNow, 1, '°C')} · ${this._fmt(outSm, 1, '°C')}`);
    } else if (hasOut) {
      set('#h-out', this._fmt(outNow, 1, '°C'));
    } else if (hasOutSm) {
      set('#h-out', this._fmt(outSm, 1, '°C'));
    }

    const maint = this._raw('maintenance') || '—';
    const icing = this._raw('icing') || '—';
    const mEl = r.querySelector('#h-maint');
    const iEl = r.querySelector('#h-icing');
    if (mEl) {
      mEl.textContent = maint;
      mEl.style.color = /optimal|ok/i.test(maint) ? 'var(--teal)' : /warn|sperr/i.test(maint) ? 'var(--orange)' : maint === '—' ? 'var(--text-strong)' : 'var(--red)';
    }
    if (iEl) {
      iEl.textContent = icing;
      iEl.style.color = /hoch|abtau/i.test(icing) ? 'var(--red)' : /mittel/i.test(icing) ? 'var(--orange)' : icing === '—' ? 'var(--text-strong)' : 'var(--teal)';
    }

    // Abtauen heute & Abtau-Wärme
    if (this._defrostStats.loaded) {
      const { count, minutes, ms, kwh } = this._defrostStats;
      const durTxt = count > 0 && ms > 0 && minutes === 0 ? '< 1 min' : `${minutes} min`;
      set('#s-defrost-cnt', `${count}× · ${durTxt}`);
      set('#s-defrost-kwh', kwh > 0.005 ? `− ${this._fmt(kwh, 2, 'kWh')}` : '0,00 kWh');
    }

    // Hydraulik-Animation & Heizkreis-Färbung
    const showWW = this._config.show_ww !== false;
    const setPipe = (id, color, dir) => {
      const p = r.querySelector(`#p-${id}`);
      const f = r.querySelector(`#p-${id}-f`);
      if (p) p.setAttribute('stroke', color);
      if (f) {
        f.setAttribute('opacity', dir ? '0.9' : '0');
        f.setAttribute('class', dir === 'fwd' ? 'flow-fwd' : dir === 'rev' ? 'flow-rev' : '');
      }
    };
    const wwPipesTop = r.querySelector('#svg-ww-pipes-top');
    const wwPipesBot = r.querySelector('#svg-ww-pipes-bot');
    if (wwPipesTop) wwPipesTop.style.display = showWW ? '' : 'none';
    if (wwPipesBot) wwPipesBot.style.display = showWW ? '' : 'none';

    const grey = 'var(--pipe-idle)', hot = 'var(--pipe-hot)', hotWW = 'var(--pipe-ww)', cold = 'var(--pipe-cold)';
    const valve = r.querySelector('#valve-tri');
    if (mode === 'heating') {
      setPipe('a', hot, 'fwd'); setPipe('b', hot, 'fwd'); setPipe('c', grey, '');
      setPipe('d', cold, 'fwd'); setPipe('e', grey, ''); setPipe('f', cold, 'fwd');
      if (valve) { valve.setAttribute('fill', hot); valve.setAttribute('transform', 'rotate(0)'); }
    } else if (mode === 'ww' && showWW) {
      setPipe('a', hotWW, 'fwd'); setPipe('b', grey, ''); setPipe('c', hotWW, 'fwd');
      setPipe('d', grey, ''); setPipe('e', cold, 'fwd'); setPipe('f', cold, 'fwd');
      if (valve) { valve.setAttribute('fill', hotWW); valve.setAttribute('transform', 'rotate(180)'); }
    } else if (mode === 'defrost') {
      setPipe('a', cold, 'fwd'); setPipe('b', cold, 'fwd'); setPipe('c', grey, '');
      setPipe('d', cold, 'fwd'); setPipe('e', grey, ''); setPipe('f', cold, 'fwd');
      if (valve) { valve.setAttribute('fill', cold); valve.setAttribute('transform', 'rotate(0)'); }
    } else {
      for (const id of ['a', 'b', 'c', 'd', 'e', 'f']) setPipe(id, grey, '');
      if (valve) valve.setAttribute('fill', 'var(--svg-rib)');
    }

    // Heizkörper / FBH Grafik-Farbe je nach Modus
    const emitterCol = mode === 'heating' ? hot : mode === 'defrost' ? cold : 'var(--svg-rib)';
    r.querySelectorAll('.hk-emitter').forEach((el) => el.setAttribute('stroke', emitterCol));
    r.querySelectorAll('.fbh-waves').forEach((el) => {
      el.setAttribute('stroke', mode === 'heating' ? hot : 'var(--svg-rib)');
      el.setAttribute('opacity', mode === 'heating' ? '0.9' : '0.3');
      el.classList.toggle('heat-wave-active', mode === 'heating');
    });
    const wwCoil = r.querySelector('#ww-coil');
    if (wwCoil) wwCoil.setAttribute('stroke', mode === 'ww' ? hotWW : 'var(--muted)');

    // Lüfter + variable Drehgeschwindigkeit
    const fanRpm = this._num('fan');
    const fanPct = this._num('fan_pct');
    const fanTxt = Number.isFinite(fanRpm)
      ? (Number.isFinite(fanPct) ? `${this._fmt(fanRpm, 0)} RPM · ${this._fmt(fanPct, 0)} %` : `${this._fmt(fanRpm, 0)} RPM`)
      : (Number.isFinite(fanPct) ? `${this._fmt(fanPct, 0)} %` : '—');
    set('#s-fan', fanTxt);

    const blades = r.querySelector('#fan-blades');
    if (blades) {
      const running = (Number.isFinite(fanPct) && fanPct > 0) || (Number.isFinite(fanRpm) && fanRpm > 0) ||
        (!this._hasCfg('fan') && !this._hasCfg('fan_pct') && mode !== 'standby');
      if (running) {
        const pct = Number.isFinite(fanPct) ? Math.max(5, Math.min(100, fanPct)) : 45;
        const dur = (3.8 - (pct / 100) * 3.3).toFixed(2);
        blades.style.setProperty('--fan-dur', `${dur}s`);
        blades.setAttribute('class', 'fan-spin');
      } else {
        blades.setAttribute('class', 'fan-stop');
      }
    }

    // Modulation mit 4 Farbstufen
    const modVal = this._num('modulation');
    const modEl = r.querySelector('#s-mod');
    if (modEl) {
      modEl.textContent = this._fmtEntity('modulation', 0, '%');
      let modCol = 'var(--text-strong)';
      if (Number.isFinite(modVal)) {
        if (modVal < 25) modCol = 'var(--muted-2)';
        else if (modVal < 45) modCol = 'var(--teal)';
        else if (modVal < 70) modCol = 'var(--orange)';
        else modCol = 'var(--red)';
      }
      modEl.setAttribute('fill', modCol);
    }

    // Hydraulik-Werte + negative Abtauleistung
    set('#s-el', this._fmtPower('electrical_power'));
    const vlIst = this._num('flow_actual');
    const rlIst = this._num('return_actual');
    const flowRate = this._num('flow_rate');
    const heatEl = r.querySelector('#s-heat');
    const heatLbl = r.querySelector('#s-heat-lbl');

    const flowRateLph = Number.isFinite(flowRate) ? flowRate * this._flowFactorToLph() : NaN;
    const rawHeat = this._num('heat_power');
    const heatKw = Number.isFinite(rawHeat) ? rawHeat * this._powerFactorToKw('heat_power') : NaN;

    const isExtractingHyd =
      mode === 'defrost' && Number.isFinite(flowRateLph) && Number.isFinite(rlIst) && Number.isFinite(vlIst) && rlIst > vlIst && flowRateLph > 0;
    const isExtractingNegHeat = mode === 'defrost' && !isExtractingHyd && Number.isFinite(heatKw) && heatKw < -0.05;

    if (isExtractingHyd || isExtractingNegHeat) {
      const extractKw = isExtractingHyd ? (flowRateLph * (rlIst - vlIst) * 1.163) / 1000 : Math.abs(heatKw);
      if (heatLbl) heatLbl.textContent = 'Abtau-Entzug';
      if (heatEl) {
        heatEl.textContent = `− ${this._fmt(extractKw, 2, 'kW')}`;
        heatEl.setAttribute('fill', 'var(--blue)');
      }
      set('#s-cop', '—');
    } else {
      const elW = this._num('electrical_power');
      const elU = String(this._resolve('electrical_power').state?.attributes?.unit_of_measurement || 'W').toLowerCase();
      const elKw = Number.isFinite(elW) ? (elU === 'kw' ? elW : elW / 1000) : NaN;
      if (heatLbl) heatLbl.textContent = 'Wärme';
      if (heatEl) {
        heatEl.textContent = this._fmtPower('heat_power');
        heatEl.setAttribute('fill', 'var(--text-strong)');
      }
      set('#s-cop', Number.isFinite(heatKw) && Number.isFinite(elKw) && elKw > 0.05 && heatKw >= 0 ? this._fmt(heatKw / elKw, 2) : '—');
    }

    set('#s-vl-soll', this._fmtEntity('flow_target', 1, '°C'));
    set('#s-vl-ist', this._fmtEntity('flow_actual', 1, '°C'));
    set('#s-rl-ist', this._fmtEntity('return_actual', 1, '°C'));
    set('#s-delta', this._fmtEntity('delta', 1, 'K'));
    set('#s-ww-ist', this._fmtEntity('ww_actual', 1, '°C'));
    set('#s-ww-soll', this._fmtEntity('ww_target', 1, '°C'));
    set('#s-press', this._fmtEntity('pressure', 1, 'bar'));
    set('#s-flow', this._fmtEntity('flow_rate', 0, 'l/h'));

    // Energieintegral + Balken
    const intVal = this._num('integral');
    set('#s-int', this._fmtEntity('integral', 0, '°min'));
    const intBar = r.querySelector('#s-int-bar');
    if (intBar) {
      const clamped = Number.isFinite(intVal) ? Math.max(-180, Math.min(0, intVal)) : 0;
      const w = (Math.abs(clamped) / 180) * 184;
      intBar.setAttribute('x', (456 - w).toFixed(1));
      intBar.setAttribute('width', w.toFixed(1));
      intBar.setAttribute('fill', clamped <= -140 ? 'var(--red)' : clamped <= -60 ? 'var(--orange)' : 'var(--teal)');
    }

    // Schalter (LPC)
    const lpcBtn = r.querySelector('[data-toggle="lpc"]');
    const lpcRaw = this._raw('lpc');
    const lpcLow = (lpcRaw || '').toLowerCase();
    const lpcOn = ['on', 'true', '1', 'aktiv', 'active'].includes(lpcLow);
    const lpcOff = ['off', 'false', '0', 'inaktiv', 'inactive'].includes(lpcLow);
    if (lpcBtn) lpcBtn.setAttribute('aria-pressed', String(lpcOn));
    set('#sw-lpc', lpcOn ? 'Ein' : lpcOff ? 'Aus' : (lpcRaw || '—'));

    // Heizen Controls
    if (this._hasCfg('climate')) {
      const hState = this._resolve('climate').state;
      const cDom = this._entityDomain('climate');
      const sollVal = cDom === 'climate' ? Number(hState?.attributes?.temperature) : this._num('climate');
      r.querySelector('#room-soll').innerHTML = `${this._fmt(sollVal, 1)}<span> °C</span>`;
      if (cDom === 'climate') {
        this._fillSelect(r.querySelector('#sel-climate'), hState?.attributes?.hvac_modes || [], hState?.state);
      }
    }
    if (this._hasCfg('heat_curve')) {
      set('#hk-badge', `Heizkurve ${this._fmt(this._num('heat_curve'), 2)}`);
    }

    // WW Controls
    if (this._hasCfg('ww_target')) {
      r.querySelector('#ww-soll-big').innerHTML = `${this._fmt(this._num('ww_target'), 1)}<span> °C</span>`;
    }
    if (this._hasCfg('ww_actual')) {
      set('#ww-ist-lbl', `WW IST ${this._fmtEntity('ww_actual', 1, '°C')}`);
    }
    if (this._hasCfg('ww_device')) {
      const wd = this._resolve('ww_device').state;
      const wDom = this._entityDomain('ww_device');
      const selWw = r.querySelector('#sel-ww-dev');
      if (wDom === 'sensor') {
        const cur = this._raw('ww_device') || '—';
        if (selWw) selWw.disabled = true;
        this._fillSelect(selWw, [cur], cur);
      } else {
        if (selWw) selWw.disabled = false;
        const opts = wd?.attributes?.operation_list || wd?.attributes?.options || [];
        const cur = wd?.attributes?.operation_mode ?? wd?.state;
        this._fillSelect(selWw, opts, cur);
      }
    }

    for (const inp of r.querySelectorAll('[data-num]')) {
      if (r.activeElement !== inp && this._hasCfg(inp.dataset.num)) {
        inp.value = this._raw(inp.dataset.num) ?? '';
      }
    }

    // Tab 2: Kältekreislauf
    const rBadge = r.querySelector('#r290-badge');
    const refName = (this._config.refrigerant ?? '').trim();
    if (rBadge && refName) {
      rBadge.dataset.mode = mode;
      rBadge.textContent = mode === 'defrost' ? `${refName} · Abtauen` : mode === 'standby' ? `${refName} · Standby` : `${refName} · Aktiv`;
    }
    r.querySelectorAll('.rf-flow').forEach((p) => {
      p.setAttribute('class', mode === 'standby' ? 'rf-flow' : mode === 'defrost' ? 'rf-flow flow-rev' : 'rf-flow flow-fwd');
      p.setAttribute('opacity', mode === 'standby' ? '0' : '0.9');
    });
    const setAll = (cls, val) => r.querySelectorAll(cls).forEach((el) => { el.textContent = val; });
    setAll('.rf-air', this._fmtEntity('air_inlet', 1, '°C'));
    setAll('.rf-evap', this._fmtEntity('evap_temp', 1, '°C'));
    setAll('.rf-suc', this._fmtEntity('suction_temp', 1, '°C'));
    setAll('.rf-hot', this._fmtEntity('hot_gas_temp', 1, '°C'));
    setAll('.rf-cond', this._fmtEntity('cond_temp', 1, '°C'));
    setAll('.rf-eevt', this._fmtEntity('eev_outlet_temp', 1, '°C'));
    setAll('.rf-eevs', this._fmtEntity('eev_steps', 0, ''));
    setAll('.rf-4way', this._fmtEntity('four_way_cycles', 0, ''));
    set('#rf-hp', this._fmtEntity('high_pressure', 1, 'bar'));
    set('#rf-lp', this._fmtEntity('low_pressure', 1, 'bar'));

    const airIn = this._num('air_inlet'), evapT = this._num('evap_temp');
    const evapDt = Number.isFinite(airIn) && Number.isFinite(evapT) ? airIn - evapT : NaN;
    const evapEl = r.querySelector('#d-evap-dt');
    const evapDot = r.querySelector('#evap-dot');
    const evapDotI = r.querySelector('#evap-dot-i');
    if (evapEl) {
      if (Number.isFinite(evapDt)) {
        const icingWarn = airIn <= 3.0 && evapDt >= 8.0;
        const icingHigh = airIn <= 3.0 && evapDt >= 10.5;
        const hint = icingHigh ? ' · ❄ Vereist!' : icingWarn ? ' · ❄ Vereist bald' : '';
        evapEl.textContent = `${this._fmt(evapDt, 1, 'K')}${hint}`;
        evapEl.style.color = icingHigh ? 'var(--red)' : icingWarn ? 'var(--orange)' : 'var(--blue)';
        if (evapDot && evapDotI) {
          evapDot.style.background = icingHigh ? 'var(--b-ww-bg)' : icingWarn ? 'var(--b-heat-bg)' : 'var(--b-def-bg)';
          evapDotI.style.background = icingHigh ? 'var(--red)' : icingWarn ? 'var(--orange)' : 'var(--blue)';
        }
      } else {
        evapEl.textContent = '—';
      }
    }

    const shA = this._num('superheat_actual'), shT = this._num('superheat_target');
    const shEl = r.querySelector('#d-sh');
    if (shEl) {
      if (this._hasCfg('superheat_actual') && this._hasCfg('superheat_target')) {
        const ok = Number.isFinite(shA) && Number.isFinite(shT) && Math.abs(shA - shT) <= 1.5;
        const col = Number.isFinite(shA) && Number.isFinite(shT) ? (ok ? 'var(--teal)' : 'var(--orange)') : 'var(--text-strong)';
        shEl.innerHTML = `<span style="color:${col}">${this._fmt(shA, 1)}</span> / ${this._fmt(shT, 1, 'K')}`;
      } else if (this._hasCfg('superheat_actual')) {
        shEl.textContent = this._fmt(shA, 1, 'K');
      } else {
        shEl.textContent = this._fmt(shT, 1, 'K');
      }
    }

    const scA = this._num('subcooling_actual'), scT = this._num('subcooling_target');
    const scEl = r.querySelector('#d-sc');
    if (scEl) {
      if (this._hasCfg('subcooling_actual') && this._hasCfg('subcooling_target')) {
        const ok = Number.isFinite(scA) && Number.isFinite(scT) && Math.abs(scA - scT) <= 1.5;
        const col = Number.isFinite(scA) && Number.isFinite(scT) ? (ok ? 'var(--teal)' : 'var(--orange)') : 'var(--text-strong)';
        scEl.innerHTML = `<span style="color:${col}">${this._fmt(scA, 1)}</span> / ${this._fmt(scT, 1, 'K')}`;
      } else if (this._hasCfg('subcooling_actual')) {
        scEl.textContent = this._fmt(scA, 1, 'K');
      } else {
        scEl.textContent = this._fmt(scT, 1, 'K');
      }
    }
  }
}

/* ============================================================================
 * VISUAL UI CONFIG EDITOR (Home Assistant Lovelace Editor)
 * ============================================================================ */
const EDITOR_LABELS = Object.freeze({
  title: 'Kartentitel',
  unit_name: 'Typ / Modell Außeneinheit (z. B. aroTHERM plus, leer = ausblenden)',
  refrigerant: 'Kältemittel-Label (z. B. R290, leer = ausblenden)',
  theme: 'Farbschema / Design',
  heating_type: 'Heizsystem (Grafik im Hydraulikschema)',
  default_tab: 'Standard-Tab',
  show_ww: 'Warmwasser-Speicher im Schema anzeigen',

  state_enum: 'Betriebszustand (Status-Sensor / Enum)',
  state_text: 'Zusatzstatus / Klartext-Sensor',
  outdoor: 'Außentemperatur',
  outdoor_smooth: 'Außentemperatur geglättet (z. B. 6,5h)',
  maintenance: 'Wartungsstatus',
  icing: 'Vereisungsrisiko',

  modulation: 'Kompressor-Modulation (%)',
  fan: 'Lüfterdrehzahl (RPM)',
  fan_pct: 'Lüfterdrehzahl (%)',
  electrical_power: 'Elektrische Leistung (W / kW)',
  heat_power: 'Thermische Heizleistung (kW)',
  flow_target: 'Vorlauf SOLL (°C)',
  flow_actual: 'Vorlauf IST (°C)',
  return_actual: 'Rücklauf IST (°C)',
  delta: 'Spreizung (K)',
  pressure: 'Anlagendruck (bar)',
  flow_rate: 'Durchfluss / Volumenstrom (l/h)',
  integral: 'Energieintegral (°min)',

  climate: 'Raumheizung / Raum SOLL (Climate / Number / Sensor)',
  heat_curve: 'Heizkurve (Number / Sensor)',
  cutoff: 'Abschalttemperatur (Number / Sensor)',
  flow_min: 'Vorlauf min. (Number / Sensor)',
  flow_max: 'Vorlauf max. (Number / Sensor)',

  ww_actual: 'Warmwasser IST (°C)',
  ww_target: 'Warmwasser SOLL (Number / Sensor)',
  ww_device: 'Betriebsart Warmwasser (Water Heater / Select / Sensor)',

  lpc: 'LPC Begrenzung aktiv (Switch / Helper / Binary Sensor)',
  lpc_limit: 'LPC Leistungslimit in W (Number / Sensor)',

  air_inlet: 'Lufteintrittstemperatur (°C)',
  evap_temp: 'Verdampfungstemperatur (°C)',
  suction_temp: 'Sauggastemperatur (°C)',
  hot_gas_temp: 'Heißgastemperatur (°C)',
  cond_temp: 'Kondensationstemperatur (°C)',
  eev_outlet_temp: 'EEV-Ausgangstemperatur (°C)',
  eev_steps: 'EEV-Position / Schritte',
  four_way_cycles: '4-Wege-Ventil Schaltvorgänge',
  high_pressure: 'Hochdruck (bar)',
  low_pressure: 'Niederdruck (bar)',
  superheat_actual: 'Überhitzung IST (K)',
  superheat_target: 'Überhitzung SOLL (K)',
  subcooling_actual: 'Unterkühlung IST (K)',
  subcooling_target: 'Unterkühlung SOLL (K)',
});

const EDITOR_SECTIONS = [
  {
    id: 'general',
    title: 'Allgemein & Darstellung',
    open: true,
    isRoot: true,
    schema: [
      { name: 'title', selector: { text: {} } },
      { name: 'unit_name', selector: { text: {} } },
      { name: 'refrigerant', selector: { text: {} } },
      {
        name: 'theme',
        selector: {
          select: {
            mode: 'dropdown',
            options: [
              { value: 'auto', label: 'Automatisch (Home Assistant Theme)' },
              { value: 'light', label: 'Hell (Light Mode)' },
              { value: 'dark', label: 'Dunkel (Dark Mode)' },
            ],
          },
        },
      },
      {
        name: 'heating_type',
        selector: {
          select: {
            mode: 'dropdown',
            options: [
              { value: 'radiator', label: 'Heizkörper (HK)' },
              { value: 'floor', label: 'Fußbodenheizung (FBH)' },
              { value: 'both', label: 'Kombiniert (HK & FBH)' },
            ],
          },
        },
      },
      {
        name: 'default_tab',
        selector: {
          select: {
            mode: 'dropdown',
            options: [
              { value: 'hydraulik', label: 'Hydraulik & Steuerung' },
              { value: 'kaelte', label: 'Kältekreislauf' },
            ],
          },
        },
      },
      { name: 'show_ww', selector: { boolean: {} } },
    ],
  },
  {
    id: 'header',
    title: 'Header & Betriebszustand',
    schema: [
      { name: 'state_enum', selector: { entity: {} } },
      { name: 'state_text', selector: { entity: {} } },
      { name: 'outdoor', selector: { entity: { domain: 'sensor' } } },
      { name: 'outdoor_smooth', selector: { entity: { domain: 'sensor' } } },
      { name: 'maintenance', selector: { entity: {} } },
      { name: 'icing', selector: { entity: {} } },
    ],
  },
  {
    id: 'hydraulik',
    title: 'Hydraulik & Außeneinheit',
    schema: [
      { name: 'modulation', selector: { entity: { domain: 'sensor' } } },
      { name: 'fan', selector: { entity: { domain: 'sensor' } } },
      { name: 'fan_pct', selector: { entity: { domain: 'sensor' } } },
      { name: 'electrical_power', selector: { entity: { domain: 'sensor' } } },
      { name: 'heat_power', selector: { entity: { domain: 'sensor' } } },
      { name: 'flow_target', selector: { entity: {} } },
      { name: 'flow_actual', selector: { entity: { domain: 'sensor' } } },
      { name: 'return_actual', selector: { entity: { domain: 'sensor' } } },
      { name: 'delta', selector: { entity: { domain: 'sensor' } } },
      { name: 'pressure', selector: { entity: { domain: 'sensor' } } },
      { name: 'flow_rate', selector: { entity: { domain: 'sensor' } } },
      { name: 'integral', selector: { entity: { domain: 'sensor' } } },
    ],
  },
  {
    id: 'heizen',
    title: 'Steuerung: Heizen',
    schema: [
      { name: 'climate', selector: { entity: { domain: ['climate', 'number', 'input_number', 'sensor'] } } },
      { name: 'heat_curve', selector: { entity: { domain: ['number', 'input_number', 'sensor'] } } },
      { name: 'cutoff', selector: { entity: { domain: ['number', 'input_number', 'sensor'] } } },
      { name: 'flow_min', selector: { entity: { domain: ['number', 'input_number', 'sensor'] } } },
      { name: 'flow_max', selector: { entity: { domain: ['number', 'input_number', 'sensor'] } } },
    ],
  },
  {
    id: 'ww',
    title: 'Steuerung: Warmwasser',
    schema: [
      { name: 'ww_actual', selector: { entity: { domain: 'sensor' } } },
      { name: 'ww_target', selector: { entity: { domain: ['number', 'input_number', 'sensor'] } } },
      { name: 'ww_device', selector: { entity: { domain: ['water_heater', 'select', 'input_select', 'sensor'] } } },
    ],
  },
  {
    id: 'lpc',
    title: 'Begrenzung (LPC)',
    schema: [
      { name: 'lpc', selector: { entity: { domain: ['switch', 'input_boolean', 'binary_sensor', 'sensor'] } } },
      { name: 'lpc_limit', selector: { entity: { domain: ['number', 'input_number', 'sensor'] } } },
    ],
  },
  {
    id: 'kaelte',
    title: 'Kältekreislauf (Tab 2 – optional)',
    schema: [
      { name: 'air_inlet', selector: { entity: { domain: 'sensor' } } },
      { name: 'evap_temp', selector: { entity: { domain: 'sensor' } } },
      { name: 'suction_temp', selector: { entity: { domain: 'sensor' } } },
      { name: 'hot_gas_temp', selector: { entity: { domain: 'sensor' } } },
      { name: 'cond_temp', selector: { entity: { domain: 'sensor' } } },
      { name: 'eev_outlet_temp', selector: { entity: { domain: 'sensor' } } },
      { name: 'eev_steps', selector: { entity: { domain: 'sensor' } } },
      { name: 'four_way_cycles', selector: { entity: { domain: 'sensor' } } },
      { name: 'high_pressure', selector: { entity: { domain: 'sensor' } } },
      { name: 'low_pressure', selector: { entity: { domain: 'sensor' } } },
      { name: 'superheat_actual', selector: { entity: { domain: 'sensor' } } },
      { name: 'superheat_target', selector: { entity: { domain: 'sensor' } } },
      { name: 'subcooling_actual', selector: { entity: { domain: 'sensor' } } },
      { name: 'subcooling_target', selector: { entity: { domain: 'sensor' } } },
    ],
  },
];

class WPHydraulikKaelteSteuerungCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = {};
    this._hass = null;
    this._forms = new Map();
    this._built = false;
  }

  setConfig(config) {
    this._config = {
      title: 'Wärmepumpe · Hydraulik & Steuerung',
      unit_name: 'Wärmepumpe',
      refrigerant: 'R290',
      theme: 'auto',
      heating_type: 'radiator',
      default_tab: 'hydraulik',
      show_ww: true,
      ...config,
      entities: { ...(config?.entities || {}) },
    };
    this._ensureBuilt();
    this._syncForms();
  }

  set hass(hass) {
    this._hass = hass;
    this._ensureBuilt();
    this._syncForms();
  }

  _ensureBuilt() {
    if (this._built) return;
    this._built = true;

    if (window.loadCardHelpers) {
      window.loadCardHelpers().catch(() => {});
    }

    this.shadowRoot.innerHTML = `<style>
      :host{display:block;font-family:var(--paper-font-body1_-_font-family,inherit);color:var(--primary-text-color)}
      .hint{font-size:12.5px;color:var(--secondary-text-color);margin:0 0 12px;line-height:1.45;padding:9px 11px;border-radius:10px;background:var(--secondary-background-color,rgba(127,127,127,.08));border:1px solid var(--divider-color,rgba(127,127,127,.2))}
      details{border:1px solid var(--divider-color,rgba(127,127,127,.25));border-radius:12px;margin-bottom:10px;overflow:hidden;background:var(--card-background-color,transparent)}
      summary{cursor:pointer;padding:11px 14px;font-weight:650;font-size:14px;user-select:none;display:flex;justify-content:space-between;align-items:center;background:var(--secondary-background-color,rgba(127,127,127,.06))}
      summary .cnt{font-size:11.5px;font-weight:500;color:var(--secondary-text-color)}
      .sec-body{padding:12px 14px}
    </style>
    <p class="hint">
      Alle Sensoren sind optional: Bleibt ein Feld leer, wird das zugehörige Element in der Karte automatisch ausgeblendet.
      Der Tab <strong>Kältekreislauf</strong> erscheint erst, sobald dort mindestens ein Sensor eingetragen ist.
    </p>
    <div id="sections"></div>`;

    const container = this.shadowRoot.querySelector('#sections');
    for (const sec of EDITOR_SECTIONS) {
      const det = document.createElement('details');
      if (sec.open) det.open = true;

      const sum = document.createElement('summary');
      const titleSpan = document.createElement('span');
      titleSpan.textContent = sec.title;
      const cntSpan = document.createElement('span');
      cntSpan.className = 'cnt';
      cntSpan.id = `cnt-${sec.id}`;
      sum.append(titleSpan, cntSpan);

      const body = document.createElement('div');
      body.className = 'sec-body';

      const form = document.createElement('ha-form');
      form.schema = sec.schema;
      form.computeLabel = (s) => EDITOR_LABELS[s.name] || s.name;
      form.addEventListener('value-changed', (ev) => this._onSectionChange(sec, ev.detail?.value || {}));

      body.append(form);
      det.append(sum, body);
      container.append(det);
      this._forms.set(sec.id, form);
    }
  }

  _syncForms() {
    if (!this._built) return;
    const entities = this._config.entities || {};

    for (const sec of EDITOR_SECTIONS) {
      const form = this._forms.get(sec.id);
      if (!form) continue;
      if (this._hass) form.hass = this._hass;

      const data = {};
      let activeCount = 0;
      for (const field of sec.schema) {
        if (sec.isRoot) {
          data[field.name] = this._config[field.name];
        } else {
          const val = entities[field.name];
          const strVal = Array.isArray(val) ? (val[0] || '') : (val || '');
          if (strVal) {
            data[field.name] = strVal;
            activeCount++;
          }
        }
      }
      form.data = data;

      const cntEl = this.shadowRoot.querySelector(`#cnt-${sec.id}`);
      if (cntEl && !sec.isRoot) {
        cntEl.textContent = activeCount > 0 ? `${activeCount} / ${sec.schema.length} belegt` : 'leer';
      }
    }
  }

  _onSectionChange(sec, value) {
    const nextConfig = {
      ...this._config,
      entities: { ...(this._config.entities || {}) },
    };

    if (sec.isRoot) {
      for (const field of sec.schema) {
        if (field.selector?.text) {
          nextConfig[field.name] = typeof value[field.name] === 'string' ? value[field.name] : '';
        } else if (field.name in value) {
          nextConfig[field.name] = value[field.name];
        }
      }
    } else {
      for (const field of sec.schema) {
        const v = value[field.name];
        if (typeof v === 'string' && v.trim() !== '') {
          nextConfig.entities[field.name] = v.trim();
        } else {
          delete nextConfig.entities[field.name];
        }
      }
    }

    this._config = nextConfig;
    this._syncForms();
    this.dispatchEvent(new CustomEvent('config-changed', {
      detail: { config: nextConfig },
      bubbles: true,
      composed: true,
    }));
  }
}

if (!customElements.get('wp-hydraulik-kaelte-steuerung-card')) {
  customElements.define('wp-hydraulik-kaelte-steuerung-card', WPHydraulikKaelteSteuerungCard);
}
if (!customElements.get('wp-hydraulik-kaelte-steuerung-card-editor')) {
  customElements.define('wp-hydraulik-kaelte-steuerung-card-editor', WPHydraulikKaelteSteuerungCardEditor);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === 'wp-hydraulik-kaelte-steuerung-card')) {
  window.customCards.push({
    type: 'wp-hydraulik-kaelte-steuerung-card',
    name: 'WP Hydraulik, Kälte & Steuerung',
    description: 'Generisches Wärmepumpen-Cockpit für Hydraulik, Steuerung und Kältekreislauf (HACS-ready)',
    preview: true,
  });
}

export { WPHydraulikKaelteSteuerungCard, WPHydraulikKaelteSteuerungCardEditor, WP_HKS_ENTITY_KEYS };
