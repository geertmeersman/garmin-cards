
// Garmin Cards — combined bundle
const VERSION = "0.0.10";
// Kaarten: activity, sleep, hrv, training, body, activity-summary



function esc(v) {
  if (v == null) return '';
  return String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}


const MAP_TILES_RASTER_PATH = '/api/map_tiles/raster/{z}/{x}/{y}.png?token={token}';
const MAP_TILES_TOKEN_REFRESH_MS = 20 * 60 * 1000;
const OSM_ATTRIBUTION = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const OSM_DIRECT_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';


function stateNum(hass, id) { const s=hass?.states[id]; if(!s)return null; const v=parseFloat(s.state); return isNaN(v)?null:v; }
function stateStr(hass, id) { return hass?.states[id]?.state??null; }
function attrNum(hass, id, attr) { const v=hass?.states[id]?.attributes?.[attr]; return v!=null?parseFloat(v):null; }
function attrVal(hass, id, attr) { return hass?.states[id]?.attributes?.[attr]??null; }


function fmtDistance(m) { return m==null?'—':m>=1000?(m/1000).toFixed(2)+' km':Math.round(m)+' m'; }
function fmtDuration(s) {
  if (s==null) return '—';
  const h=Math.floor(s/3600),m=Math.floor((s%3600)/60),sec=Math.floor(s%60);
  return h>0?`${h}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`:`${m}:${String(sec).padStart(2,'0')}`;
}
function fmtMinutes(min, hass) { if(min==null)return'—'; min=Math.round(min); const h=Math.floor(min/60),m= min%60; const hu=t(hass,'unit_hour_short'), mu=t(hass,'unit_minute_short'); return h>0?`${h}${hu} ${String(m).padStart(2, '0')}${mu}`:`${m}${mu}`; }
function fmtPace(mps) { if(!mps||mps<=0)return'—'; const s=1000/mps; return`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')} /km`; }
function fmtSpeed(mps) { return mps!=null?(mps*3.6).toFixed(1)+' km/h':'—'; }
function fmtWatt(w)    { return w!=null?Math.round(w)+' W':'—'; }
function fmtHR(b)      { return b!=null?b+' bpm':'—'; }
function fmtElev(m)    { return m!=null?Math.round(m)+' m':'—'; }
function fmtCal(k)     { return k!=null?Math.round(k)+' kcal':'—'; }
function fmtNum(n, d=0){ return n!=null?n.toFixed(d):'—'; }
function fmtTime(v) {
  if (!v||v==='unknown'||v==='unavailable') return '—';
  try { const d=new Date(v); return isNaN(d)?'—':d.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'}); } catch(_){return'—';}
}


function isCycling(t) { if(!t)return false; const l=t.toLowerCase(); return l.includes('cycling')||l.includes('bike')||l.includes('biking')||l.includes('ride'); }
function scoreColor(v, max=100) { if(v==null)return'var(--secondary-text-color)'; const p=v/max; if(p>=0.7)return'#6bcb77'; if(p>=0.4)return'#ffd166'; return'#f4845f'; }
function sleepScoreColor(s) { if(s==null)return'var(--secondary-text-color)'; if(s>=80)return'#6bcb77'; if(s>=60)return'#ffd166'; return'#e63946'; }
function statusColor(s) { if(!s)return'var(--secondary-text-color)'; const l=s.toLowerCase(); if(['balanced','peaking','productive'].includes(l))return'#6bcb77'; if(['low','maintaining','recovery'].includes(l))return'#ffd166'; return'#f4845f'; }
function batteryColor(p) { if(p==null)return'var(--secondary-text-color)'; if(p>=75)return'#6bcb77'; if(p>=40)return'#ffd166'; return'#f4845f'; }
function batteryIcon(p) { if(p==null)return'mdi:battery-unknown'; if(p>=90)return'mdi:battery'; if(p>=75)return'mdi:battery-80'; if(p>=55)return'mdi:battery-60'; if(p>=35)return'mdi:battery-40'; if(p>=15)return'mdi:battery-20'; return'mdi:battery-alert'; }


function zonesHtml(times, colors, labels) {
  const total=times.reduce((a,b)=>a+b,0);
  if (!total) return '';
  const bars=times.map((t,i)=>`<div class="zone-bar" style="flex:${t};background:${colors[i]}" title="${labels[i]}: ${fmtDuration(t)} (${(t/total*100).toFixed(1)}%)"></div>`).join('');
  const legend=times.map((t,i)=>{if(!t)return'';return`<div class="zone-legend-item"><span class="zone-dot" style="background:${colors[i]}"></span><span class="zone-legend-label">${labels[i]}</span><span class="zone-legend-val">${fmtDuration(t)} <span class="zone-pct">${(t/total*100).toFixed(0)}%</span></span></div>`;}).join('');
  return `<div class="zone-bars">${bars}</div><div class="zone-legend">${legend}</div>`;
}

function progressBar(hass, value, goal, color) {
  if (value==null||goal==null||goal===0) return '';
  const pct=Math.min(100,(value/goal)*100);
  return `<div class="progress-wrap"><div class="progress-track"><div class="progress-fill" style="width:${pct.toFixed(1)}%;background:${color}"></div></div><span class="progress-label">${Math.round(pct)}${t(hass,'of_goal')}</span></div>`;
}


async function loadHistory(hass, entityId, days) {
  const end=new Date(), start=new Date(end-days*86400*1000);
  try {
    const result=await hass.connection.sendMessagePromise({type:'recorder/statistics_during_period',start_time:start.toISOString(),end_time:end.toISOString(),statistic_ids:[entityId],period:'day',units:{},types:['mean']});
    const stats=result?.[entityId]||[];
    if (stats.length) return stats.filter(s=>s.mean!=null).map(s=>({date:s.start,value:Math.round(s.mean)}));
  } catch(_e){ /* ignore */ }
  try {
    const result=await hass.connection.sendMessagePromise({type:'history/history_during_period',start_time:start.toISOString(),end_time:end.toISOString(),entity_ids:[entityId],minimal_response:true,no_attributes:true,significant_changes_only:false});
    const states=result?.[entityId]||[];
    const byDay={};
    for(const s of states){const v=parseFloat(s.s??s.state);if(isNaN(v))continue;const day=(s.lu?new Date(s.lu*1000):new Date(s.last_updated)).toISOString().slice(0,10);byDay[day]=v;}
    return Object.entries(byDay).sort(([a],[b])=>a.localeCompare(b)).map(([date,value])=>({date,value:Math.round(value)}));
  } catch(_e2){ /* ignore */ }
  return [];
}


function buildLineChart(points, color, opts={}, noHistoryMsg) {
  if (!points.length) return noHistoryMsg || '<div class="no-history">No history available</div>';
  const {minY:forceMin, maxY:forceMax, refLines=[], H=120} = opts;
  const W=600, PAD={top:10,right:32,bottom:24,left:36};
  const cW=W-PAD.left-PAD.right, cH=H-PAD.top-PAD.bottom;
  const vals=points.map(p=>p.value);
  const allY=[...vals,...refLines.map(r=>[r.value,r.y1,r.y2]).flat()].filter(v=>v!=null);
  const minY=forceMin??Math.floor(allY.reduce((a,b)=>Math.min(a,b),Infinity)*0.95);
  const maxY=forceMax??Math.ceil(allY.reduce((a,b)=>Math.max(a,b),-Infinity)*1.05);
  const rangeY=maxY-minY||1;
  const xScale=i=>PAD.left+(i/(points.length-1||1))*cW;
  const yScale=v=>PAD.top+cH-((v-minY)/rangeY)*cH;
  const zones=refLines.filter(r=>r.type==='zone'&&r.y1!=null&&r.y2!=null).map(r=>`<rect x="${PAD.left}" y="${yScale(r.y2)}" width="${cW}" height="${Math.abs(yScale(r.y1)-yScale(r.y2))}" fill="${r.color}" opacity="0.12"/>`);
  const refs=refLines.filter(r=>r.type==='line'&&r.value!=null).map(r=>`<line x1="${PAD.left}" y1="${yScale(r.value)}" x2="${PAD.left+cW}" y2="${yScale(r.value)}" stroke="${r.color}" stroke-width="1" stroke-dasharray="4,3" opacity="0.6"/><text x="${PAD.left+cW+2}" y="${yScale(r.value)+4}" font-size="9" fill="${r.color}" opacity="0.8">${r.value}</text>`);
  const linePts=points.map((p,i)=>`${i===0?'M':'L'}${xScale(i).toFixed(1)},${yScale(p.value).toFixed(1)}`).join(' ');
  const areaPath=`${linePts} L${xScale(points.length-1).toFixed(1)},${(PAD.top+cH).toFixed(1)} L${PAD.left.toFixed(1)},${(PAD.top+cH).toFixed(1)} Z`;
  const lastX=xScale(points.length-1), lastY=yScale(points[points.length-1].value);
  const labelStep=Math.max(1,Math.floor((points.length-1)/(Math.min(5,points.length)-1||1)));
  const xLabels=[],yLabels=[];
  for(let i=0;i<points.length;i+=labelStep){const d=new Date(points[i].date);xLabels.push(`<text x="${xScale(i).toFixed(1)}" y="${H-4}" font-size="9" fill="var(--secondary-text-color)" text-anchor="middle">${d.getDate()}/${d.getMonth()+1}</text>`);}
  for(let i=0;i<=4;i++){const val=Math.round(minY+(rangeY/4)*i);const y=yScale(val);yLabels.push(`<text x="${PAD.left-4}" y="${y+3}" font-size="9" fill="var(--secondary-text-color)" text-anchor="end">${val}</text><line x1="${PAD.left}" y1="${y}" x2="${PAD.left+cW}" y2="${y}" stroke="var(--divider-color)" stroke-width="0.5"/>`);}
  const uid=Math.random().toString(36).slice(2,7);
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;">${zones.join('')}${yLabels.join('')}${refs.join('')}<defs><linearGradient id="g-${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${color}" stop-opacity="0.3"/><stop offset="100%" stop-color="${color}" stop-opacity="0"/></linearGradient><clipPath id="c-${uid}"><rect x="${PAD.left}" y="${PAD.top}" width="${cW}" height="${cH}"/></clipPath></defs><g clip-path="url(#c-${uid})"><path d="${areaPath}" fill="url(#g-${uid})"/><path d="${linePts}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${lastX}" cy="${lastY}" r="4" fill="${color}"/></g>${xLabels.join('')}</svg>`;
}


const TRANSLATIONS = {
  nl: {
    no_data: 'Geen data beschikbaar', no_route: 'Geen routedata beschikbaar',
    no_history: 'Geen historiek beschikbaar', start: 'Start', end: 'Einde',
    of_goal: '% van doel',
    activity: 'Activiteit', distance: 'Afstand', duration: 'Duur',
    speed: 'Snelheid', pace: 'Tempo', calories: 'Calorieën',
    avg_hr: 'Gem. HR', max_hr: 'Max HR', elevation_gain: 'Stijging',
    elevation_loss: 'Daling', avg_power: 'Gem. vermogen', max_power: 'Max vermogen',
    norm_power: 'Norm. vermogen', hr_zones: 'Hartslagzones', power_zones: 'Vermogenszones',
    sleep_score: 'Slaapscore', bedtime: 'Slaaptijd', wake_time: 'Wektijd',
    total: 'Totaal', sleep_stages: 'Slaapfasen', deep_sleep: 'Diepe slaap',
    light_sleep: 'Lichte slaap', rem_sleep: 'REM slaap', awake: 'Wakker',
    vitals: 'Metingen', hrv: 'HRV', resting_hr: 'Rust HR',
    spo2: 'SpO2', respiration: 'Ademhaling', body_battery: 'Body Battery',
    hrv_status: 'HRV Status', baseline: 'Baseline', last_night: 'Afgelopen nacht',
    weekly_avg: 'Weekgemiddelde', five_min_peak: '5-min piek',
    history: 'Historiek', days: 'dagen',
    readiness: 'Gereedheid', morning: 'Ochtend', recovery_time: 'Hersteltijd',
    training_readiness: 'Trainingsgereedheid', vo2max: 'VO2max',
    running: 'Lopen', cycling: 'Fietsen', lactate_threshold: 'Lactaatdrempel',
    training_status: 'Trainingsstatus', endurance: 'Uithoudingsvermogen',
    hill_score: 'Heuvel score', scores: 'Scores',
    body_battery_highest: 'Hoogste', body_battery_lowest: 'Laagste',
    charged: 'Opgeladen', drained: 'Verbruikt',
    composition: 'Lichaamssamenstelling', weight: 'Gewicht', bmi: 'BMI',
    body_fat: 'Vetpercentage', body_water: 'Waterpercentage',
    muscle_mass: 'Spiermassa', bone_mass: 'Botmassa',
    fitness_age: 'Fitnessleeftijd', achievable: 'Haalbaar',
    calendar_age: 'Kalenderleeftijd', metabolic_age: 'Metabolische leeftijd',
    steps: 'Stappen', yesterday: 'gisteren', intensity_minutes: 'Intensiteitsminuten',
    moderate: 'Matig', vigorous: 'Intensief', active_calories: 'Actief',
    bmr: 'BMR', total_calories: 'Totaal', active_time: 'Actief', sedentary_time: 'Zittend',
    entity_label: 'Garmin sensor (bepaalt het account)',
    title_label: 'Titel', map_height_label: 'Kaart hoogte',
    color_label: 'Kleur', history_days_label: 'Historiek (dagen)',
    sections: 'Secties', show_map: 'Kaart', show_stats: 'Statistieken',
    show_power: 'Vermogen', show_hr_zones: 'Hartslagzones',
    show_pwr_zones: 'Vermogenszones', show_score: 'Score & tijden',
    show_stages: 'Slaapfasen', show_vitals: 'Metingen (HRV, SpO2, ...)',
    show_status: 'Status & baseline', show_history: 'Historiek grafiek',
    show_readiness: 'Trainingsgereedheid', show_vo2max: 'VO2max',
    show_scores: 'Scores (uithoudingsvermogen, heuvel)',
    show_body_battery: 'Body battery', show_composition: 'Lichaamssamenstelling',
    show_fitness_age: 'Fitnessleeftijd', show_steps: 'Stappen',
    show_intensity: 'Intensiteitsminuten', show_calories: 'Calorieën & activiteit',
    sensors_title: 'Sensoren', sensors_only_low: 'Enkel lage/kritieke batterij',
    sensors_last_conn: 'Laatste verbinding', sensors_none: 'Geen sensoren gevonden',
    sensors_entity_label: 'Sensor entiteit',
    title_activity: 'Laatste activiteit', title_sleep: 'Slaap', title_hrv: 'HRV',
    title_training: 'Training', title_body: 'Lichaam', title_summary: 'Dagelijkse activiteit', title_sensors: 'Sensoren',
    zone_recovery: 'Herstel', zone_aerobic: 'Aëroob', zone_tempo: 'Tempo', zone_threshold: 'Drempel',
    zone_active_recovery: 'Actief herstel', zone_endurance: 'Uithoudingsvermogen',
    act_road_biking: 'Wielrennen', act_cycling: 'Fietsen', act_gravel_cycling: 'Gravel fietsen',
    act_mountain_biking: 'Mountainbiken', act_indoor_cycling: 'Indoor fietsen', act_virtual_ride: 'Virtueel fietsen',
    act_e_bike: 'E-bike', act_e_bike_mountain: 'E-bike mountainbike', act_recumbent_cycling: 'Ligfiets',
    act_running: 'Hardlopen', act_trail_running: 'Trailrunning', act_treadmill: 'Loopband',
    act_track_running: 'Baanloop', act_ultra_run: 'Ultraloop', act_obstacle_run: 'Hindernisloop',
    act_walking: 'Wandelen', act_hiking: 'Wandelen', act_speed_walking: 'Snelwandelen',
    act_swimming: 'Zwemmen', act_lap_swimming: 'Baanzwemmen', act_open_water_swimming: 'Openwaterzwemmen',
    act_triathlon: 'Triathlon', act_strength_training: 'Krachttraining', act_cardio_training: 'Cardiotraining',
    act_yoga: 'Yoga', act_pilates: 'Pilates', act_fitness_equipment: 'Fitnessapparaat', act_elliptical: 'Crosstrainer',
    act_stair_climbing: 'Trapklimmen', act_rowing: 'Roeien', act_indoor_rowing: 'Indoor roeien',
    act_skiing: 'Skiën', act_backcountry_skiing: 'Backcountry skiën', act_snowboarding: 'Snowboarden',
    act_tennis: 'Tennis', act_golf: 'Golf', act_surfing: 'Surfen', act_kayaking: 'Kajakken',
    act_sup: 'Stand-up paddleboarden', act_other: 'Overig',
    hrv_balanced: 'Gebalanceerd', hrv_low: 'Laag', hrv_unbalanced: 'Ongebalanceerd', hrv_poor: 'Slecht', hrv_unknown: 'Onbekend',
    ts_peaking: 'Piekfase', ts_productive: 'Productief', ts_maintaining: 'Onderhoud', ts_recovery: 'Herstel',
    ts_unproductive: 'Onproductief', ts_strained: 'Overbelast', ts_detraining: 'Detraining',
    ts_no_status: 'Geen status', ts_unknown: 'Onbekend', ts_base: 'Basisopbouw',
    rl_excellent: 'Uitstekend', rl_good: 'Goed', rl_moderate: 'Matig', rl_low: 'Laag',
    rl_poor: 'Slecht', rl_recovery: 'Herstel', rl_high: 'Hoog',
    unit_hour_short: 'u', unit_minute_short: 'm',
  },
  fr: {
    no_data: 'Aucune donnée disponible', no_route: 'Aucune donnée de route',
    no_history: 'Aucun historique disponible', start: 'Départ', end: 'Arrivée',
    of_goal: '% de l\'objectif',
    activity: 'Activité', distance: 'Distance', duration: 'Durée',
    speed: 'Vitesse', pace: 'Allure', calories: 'Calories',
    avg_hr: 'FC moy.', max_hr: 'FC max', elevation_gain: 'Montée',
    elevation_loss: 'Descente', avg_power: 'Puissance moy.', max_power: 'Puissance max',
    norm_power: 'Puissance norm.', hr_zones: 'Zones FC', power_zones: 'Zones de puissance',
    sleep_score: 'Score sommeil', bedtime: 'Coucher', wake_time: 'Réveil',
    total: 'Total', sleep_stages: 'Phases de sommeil', deep_sleep: 'Sommeil profond',
    light_sleep: 'Sommeil léger', rem_sleep: 'Sommeil REM', awake: 'Éveillé',
    vitals: 'Mesures', hrv: 'VFC', resting_hr: 'FC repos',
    spo2: 'SpO2', respiration: 'Respiration', body_battery: 'Batterie corporelle',
    hrv_status: 'Statut VFC', baseline: 'Référence', last_night: 'Nuit dernière',
    weekly_avg: 'Moy. hebdo.', five_min_peak: 'Pic 5 min',
    history: 'Historique', days: 'jours',
    readiness: 'Préparation', morning: 'Matin', recovery_time: 'Récupération',
    training_readiness: 'Préparation entraînement', vo2max: 'VO2max',
    running: 'Course', cycling: 'Vélo', lactate_threshold: 'Seuil lactate',
    training_status: 'Statut entraînement', endurance: 'Endurance',
    hill_score: 'Score côtes', scores: 'Scores',
    body_battery_highest: 'Max', body_battery_lowest: 'Min',
    charged: 'Chargé', drained: 'Consommé',
    composition: 'Composition corporelle', weight: 'Poids', bmi: 'IMC',
    body_fat: '% graisse', body_water: '% eau',
    muscle_mass: 'Masse musculaire', bone_mass: 'Masse osseuse',
    fitness_age: 'Âge fitness', achievable: 'Atteignable',
    calendar_age: 'Âge réel', metabolic_age: 'Âge métabolique',
    steps: 'Pas', yesterday: 'hier', intensity_minutes: "Minutes d'intensité",
    moderate: 'Modéré', vigorous: 'Intense', active_calories: 'Actif',
    bmr: 'MB', total_calories: 'Total', active_time: 'Actif', sedentary_time: 'Sédentaire',
    entity_label: 'Capteur Garmin (détermine le compte)',
    title_label: 'Titre', map_height_label: 'Hauteur carte',
    color_label: 'Couleur', history_days_label: 'Historique (jours)',
    sections: 'Sections', show_map: 'Carte', show_stats: 'Statistiques',
    show_power: 'Puissance', show_hr_zones: 'Zones FC',
    show_pwr_zones: 'Zones de puissance', show_score: 'Score & horaires',
    show_stages: 'Phases de sommeil', show_vitals: 'Mesures (VFC, SpO2, ...)',
    show_status: 'Statut & référence', show_history: 'Graphique historique',
    show_readiness: 'Préparation entraînement', show_vo2max: 'VO2max',
    show_scores: 'Scores (endurance, côtes)',
    show_body_battery: 'Batterie corporelle', show_composition: 'Composition corporelle',
    show_fitness_age: 'Âge fitness', show_steps: 'Pas',
    show_intensity: "Minutes d'intensité", show_calories: 'Calories & activité',
    sensors_title: 'Capteurs', sensors_only_low: 'Seulement batterie faible/critique',
    sensors_last_conn: 'Dernière connexion', sensors_none: 'Aucun capteur trouvé',
    sensors_entity_label: 'Entité capteur',
    title_activity: 'Dernière activité', title_sleep: 'Sommeil', title_hrv: 'VFC',
    title_training: 'Entraînement', title_body: 'Corps', title_summary: 'Activité quotidienne', title_sensors: 'Capteurs',
    zone_recovery: 'Récupération', zone_aerobic: 'Aérobie', zone_tempo: 'Tempo', zone_threshold: 'Seuil',
    zone_active_recovery: 'Récupération active', zone_endurance: 'Endurance',
    act_road_biking: 'Cyclisme', act_cycling: 'Vélo', act_gravel_cycling: 'Gravel',
    act_mountain_biking: 'VTT', act_indoor_cycling: 'Vélo indoor', act_virtual_ride: 'Vélo virtuel',
    act_e_bike: 'E-bike', act_e_bike_mountain: 'E-bike VTT', act_recumbent_cycling: 'Vélo couché',
    act_running: 'Course à pied', act_trail_running: 'Trail', act_treadmill: 'Tapis roulant',
    act_track_running: 'Athlétisme', act_ultra_run: 'Ultra', act_obstacle_run: 'Course à obstacles',
    act_walking: 'Marche', act_hiking: 'Randonnée', act_speed_walking: 'Marche rapide',
    act_swimming: 'Natation', act_lap_swimming: 'Natation en bassin', act_open_water_swimming: 'Natation en eau libre',
    act_triathlon: 'Triathlon', act_strength_training: 'Musculation', act_cardio_training: 'Cardio',
    act_yoga: 'Yoga', act_pilates: 'Pilates', act_fitness_equipment: 'Appareil fitness', act_elliptical: 'Elliptique',
    act_stair_climbing: 'Escaliers', act_rowing: 'Aviron', act_indoor_rowing: 'Aviron indoor',
    act_skiing: 'Ski', act_backcountry_skiing: 'Ski de randonnée', act_snowboarding: 'Snowboard',
    act_tennis: 'Tennis', act_golf: 'Golf', act_surfing: 'Surf', act_kayaking: 'Kayak',
    act_sup: 'Stand-up paddle', act_other: 'Autre',
    hrv_balanced: 'Équilibré', hrv_low: 'Faible', hrv_unbalanced: 'Déséquilibré', hrv_poor: 'Mauvais', hrv_unknown: 'Inconnu',
    ts_peaking: 'Pic de forme', ts_productive: 'Productif', ts_maintaining: 'Maintien', ts_recovery: 'Récupération',
    ts_unproductive: 'Improductif', ts_strained: 'Surmenage', ts_detraining: 'Désentraînement',
    ts_no_status: 'Aucun statut', ts_unknown: 'Inconnu', ts_base: 'Construction de base',
    rl_excellent: 'Excellent', rl_good: 'Bon', rl_moderate: 'Modéré', rl_low: 'Faible',
    rl_poor: 'Mauvais', rl_recovery: 'Récupération', rl_high: 'Élevé',
    unit_hour_short: 'h', unit_minute_short: 'min',
  },
  de: {
    no_data: 'Keine Daten verfügbar', no_route: 'Keine Routendaten',
    no_history: 'Kein Verlauf verfügbar', start: 'Start', end: 'Ende',
    of_goal: '% des Ziels',
    activity: 'Aktivität', distance: 'Distanz', duration: 'Dauer',
    speed: 'Geschwindigkeit', pace: 'Tempo', calories: 'Kalorien',
    avg_hr: 'Ø HF', max_hr: 'Max HF', elevation_gain: 'Anstieg',
    elevation_loss: 'Abstieg', avg_power: 'Ø Leistung', max_power: 'Max Leistung',
    norm_power: 'Norm. Leistung', hr_zones: 'HF-Zonen', power_zones: 'Leistungszonen',
    sleep_score: 'Schlafwert', bedtime: 'Schlafenszeit', wake_time: 'Aufwachzeit',
    total: 'Gesamt', sleep_stages: 'Schlafphasen', deep_sleep: 'Tiefschlaf',
    light_sleep: 'Leichtschlaf', rem_sleep: 'REM-Schlaf', awake: 'Wach',
    vitals: 'Messwerte', hrv: 'HRV', resting_hr: 'Ruhe-HF',
    spo2: 'SpO2', respiration: 'Atmung', body_battery: 'Body Battery',
    hrv_status: 'HRV-Status', baseline: 'Grundlinie', last_night: 'Letzte Nacht',
    weekly_avg: 'Wochendurchschnitt', five_min_peak: '5-Min-Spitze',
    history: 'Verlauf', days: 'Tage',
    readiness: 'Bereitschaft', morning: 'Morgen', recovery_time: 'Erholungszeit',
    training_readiness: 'Trainingsbereitschaft', vo2max: 'VO2max',
    running: 'Laufen', cycling: 'Radfahren', lactate_threshold: 'Laktatschwelle',
    training_status: 'Trainingsstatus', endurance: 'Ausdauer',
    hill_score: 'Bergwertung', scores: 'Wertungen',
    body_battery_highest: 'Höchst', body_battery_lowest: 'Niedrigst',
    charged: 'Geladen', drained: 'Verbraucht',
    composition: 'Körperzusammensetzung', weight: 'Gewicht', bmi: 'BMI',
    body_fat: 'Körperfett', body_water: 'Körperwasser',
    muscle_mass: 'Muskelmasse', bone_mass: 'Knochenmasse',
    fitness_age: 'Fitnessalter', achievable: 'Erreichbar',
    calendar_age: 'Kalenderalter', metabolic_age: 'Stoffwechselalter',
    steps: 'Schritte', yesterday: 'gestern', intensity_minutes: 'Intensitätsminuten',
    moderate: 'Moderat', vigorous: 'Intensiv', active_calories: 'Aktiv',
    bmr: 'Grundumsatz', total_calories: 'Gesamt', active_time: 'Aktiv', sedentary_time: 'Sitzend',
    entity_label: 'Garmin-Sensor (bestimmt das Konto)',
    title_label: 'Titel', map_height_label: 'Kartenhöhe',
    color_label: 'Farbe', history_days_label: 'Verlauf (Tage)',
    sections: 'Abschnitte', show_map: 'Karte', show_stats: 'Statistiken',
    show_power: 'Leistung', show_hr_zones: 'HF-Zonen',
    show_pwr_zones: 'Leistungszonen', show_score: 'Wert & Zeiten',
    show_stages: 'Schlafphasen', show_vitals: 'Messwerte (HRV, SpO2, ...)',
    show_status: 'Status & Grundlinie', show_history: 'Verlaufsdiagramm',
    show_readiness: 'Trainingsbereitschaft', show_vo2max: 'VO2max',
    show_scores: 'Wertungen (Ausdauer, Berge)',
    show_body_battery: 'Body Battery', show_composition: 'Körperzusammensetzung',
    show_fitness_age: 'Fitnessalter', show_steps: 'Schritte',
    show_intensity: 'Intensitätsminuten', show_calories: 'Kalorien & Aktivität',
    sensors_title: 'Sensoren', sensors_only_low: 'Nur niedrige/kritische Batterie',
    sensors_last_conn: 'Letzte Verbindung', sensors_none: 'Keine Sensoren gefunden',
    sensors_entity_label: 'Sensor-Entität',
    title_activity: 'Letzte Aktivität', title_sleep: 'Schlaf', title_hrv: 'HRV',
    title_training: 'Training', title_body: 'Körper', title_summary: 'Tägliche Aktivität', title_sensors: 'Sensoren',
    zone_recovery: 'Erholung', zone_aerobic: 'Aerob', zone_tempo: 'Tempo', zone_threshold: 'Schwelle',
    zone_active_recovery: 'Aktive Erholung', zone_endurance: 'Ausdauer',
    act_road_biking: 'Radsport', act_cycling: 'Radfahren', act_gravel_cycling: 'Gravel',
    act_mountain_biking: 'Mountainbike', act_indoor_cycling: 'Indoor-Radfahren', act_virtual_ride: 'Virtuelles Radfahren',
    act_e_bike: 'E-Bike', act_e_bike_mountain: 'E-Bike Mountainbike', act_recumbent_cycling: 'Liegerad',
    act_running: 'Laufen', act_trail_running: 'Trailrunning', act_treadmill: 'Laufband',
    act_track_running: 'Bahnlauf', act_ultra_run: 'Ultralauf', act_obstacle_run: 'Hindernislauf',
    act_walking: 'Gehen', act_hiking: 'Wandern', act_speed_walking: 'Schnellgehen',
    act_swimming: 'Schwimmen', act_lap_swimming: 'Bahnschwimmen', act_open_water_swimming: 'Freiwasserschwimmen',
    act_triathlon: 'Triathlon', act_strength_training: 'Krafttraining', act_cardio_training: 'Cardiotraining',
    act_yoga: 'Yoga', act_pilates: 'Pilates', act_fitness_equipment: 'Fitnessgerät', act_elliptical: 'Crosstrainer',
    act_stair_climbing: 'Treppensteigen', act_rowing: 'Rudern', act_indoor_rowing: 'Indoor-Rudern',
    act_skiing: 'Skifahren', act_backcountry_skiing: 'Skitouren', act_snowboarding: 'Snowboarden',
    act_tennis: 'Tennis', act_golf: 'Golf', act_surfing: 'Surfen', act_kayaking: 'Kajak',
    act_sup: 'Stand-up-Paddeln', act_other: 'Sonstiges',
    hrv_balanced: 'Ausgeglichen', hrv_low: 'Niedrig', hrv_unbalanced: 'Unausgeglichen', hrv_poor: 'Schlecht', hrv_unknown: 'Unbekannt',
    ts_peaking: 'Hochform', ts_productive: 'Produktiv', ts_maintaining: 'Erhaltung', ts_recovery: 'Erholung',
    ts_unproductive: 'Unproduktiv', ts_strained: 'Überlastet', ts_detraining: 'Detraining',
    ts_no_status: 'Kein Status', ts_unknown: 'Unbekannt', ts_base: 'Grundlagenaufbau',
    rl_excellent: 'Ausgezeichnet', rl_good: 'Gut', rl_moderate: 'Mäßig', rl_low: 'Niedrig',
    rl_poor: 'Schlecht', rl_recovery: 'Erholung', rl_high: 'Hoch',
    unit_hour_short: 'Std', unit_minute_short: 'Min',
  },
  es: {
    no_data: 'No hay datos disponibles', no_route: 'No hay datos de ruta',
    no_history: 'No hay historial disponible', start: 'Inicio', end: 'Fin',
    of_goal: '% del objetivo',
    activity: 'Actividad', distance: 'Distancia', duration: 'Duración',
    speed: 'Velocidad', pace: 'Ritmo', calories: 'Calorías',
    avg_hr: 'FC media', max_hr: 'FC máx', elevation_gain: 'Desnivel +',
    elevation_loss: 'Desnivel -', avg_power: 'Potencia media', max_power: 'Potencia máx',
    norm_power: 'Potencia norm.', hr_zones: 'Zonas FC', power_zones: 'Zonas de potencia',
    sleep_score: 'Puntuación sueño', bedtime: 'Hora de dormir', wake_time: 'Hora de despertar',
    total: 'Total', sleep_stages: 'Fases del sueño', deep_sleep: 'Sueño profundo',
    light_sleep: 'Sueño ligero', rem_sleep: 'Sueño REM', awake: 'Despierto',
    vitals: 'Mediciones', hrv: 'VFC', resting_hr: 'FC reposo',
    spo2: 'SpO2', respiration: 'Respiración', body_battery: 'Batería corporal',
    hrv_status: 'Estado VFC', baseline: 'Referencia', last_night: 'Anoche',
    weekly_avg: 'Media semanal', five_min_peak: 'Pico 5 min',
    history: 'Historial', days: 'días',
    readiness: 'Preparación', morning: 'Mañana', recovery_time: 'Tiempo de recuperación',
    training_readiness: 'Preparación entrenamiento', vo2max: 'VO2máx',
    running: 'Carrera', cycling: 'Ciclismo', lactate_threshold: 'Umbral de lactato',
    training_status: 'Estado entrenamiento', endurance: 'Resistencia',
    hill_score: 'Puntuación cuestas', scores: 'Puntuaciones',
    body_battery_highest: 'Máximo', body_battery_lowest: 'Mínimo',
    charged: 'Cargado', drained: 'Consumido',
    composition: 'Composición corporal', weight: 'Peso', bmi: 'IMC',
    body_fat: '% grasa', body_water: '% agua',
    muscle_mass: 'Masa muscular', bone_mass: 'Masa ósea',
    fitness_age: 'Edad fitness', achievable: 'Alcanzable',
    calendar_age: 'Edad real', metabolic_age: 'Edad metabólica',
    steps: 'Pasos', yesterday: 'ayer', intensity_minutes: 'Minutos de intensidad',
    moderate: 'Moderado', vigorous: 'Intenso', active_calories: 'Activo',
    bmr: 'TMB', total_calories: 'Total', active_time: 'Activo', sedentary_time: 'Sedentario',
    entity_label: 'Sensor Garmin (determina la cuenta)',
    title_label: 'Título', map_height_label: 'Altura del mapa',
    color_label: 'Color', history_days_label: 'Historial (días)',
    sections: 'Secciones', show_map: 'Mapa', show_stats: 'Estadísticas',
    show_power: 'Potencia', show_hr_zones: 'Zonas FC',
    show_pwr_zones: 'Zonas de potencia', show_score: 'Puntuación y tiempos',
    show_stages: 'Fases del sueño', show_vitals: 'Mediciones (VFC, SpO2, ...)',
    show_status: 'Estado y referencia', show_history: 'Gráfico historial',
    show_readiness: 'Preparación entrenamiento', show_vo2max: 'VO2máx',
    show_scores: 'Puntuaciones (resistencia, cuestas)',
    show_body_battery: 'Batería corporal', show_composition: 'Composición corporal',
    show_fitness_age: 'Edad fitness', show_steps: 'Pasos',
    show_intensity: 'Minutos de intensidad', show_calories: 'Calorías y actividad',
    sensors_title: 'Sensores', sensors_only_low: 'Solo batería baja/crítica',
    sensors_last_conn: 'Última conexión', sensors_none: 'No se encontraron sensores',
    sensors_entity_label: 'Entidad sensor',
    title_activity: 'Última actividad', title_sleep: 'Sueño', title_hrv: 'VFC',
    title_training: 'Entrenamiento', title_body: 'Cuerpo', title_summary: 'Actividad diaria', title_sensors: 'Sensores',
    zone_recovery: 'Recuperación', zone_aerobic: 'Aeróbico', zone_tempo: 'Tempo', zone_threshold: 'Umbral',
    zone_active_recovery: 'Recuperación activa', zone_endurance: 'Resistencia',
    act_road_biking: 'Ciclismo en carretera', act_cycling: 'Ciclismo', act_gravel_cycling: 'Gravel',
    act_mountain_biking: 'Mountain bike', act_indoor_cycling: 'Ciclismo indoor', act_virtual_ride: 'Ciclismo virtual',
    act_e_bike: 'Bici eléctrica', act_e_bike_mountain: 'E-bike montaña', act_recumbent_cycling: 'Bici reclinada',
    act_running: 'Carrera', act_trail_running: 'Trail running', act_treadmill: 'Cinta de correr',
    act_track_running: 'Atletismo', act_ultra_run: 'Ultra', act_obstacle_run: 'Carrera de obstáculos',
    act_walking: 'Caminar', act_hiking: 'Senderismo', act_speed_walking: 'Marcha atlética',
    act_swimming: 'Natación', act_lap_swimming: 'Natación en piscina', act_open_water_swimming: 'Natación en aguas abiertas',
    act_triathlon: 'Triatlón', act_strength_training: 'Musculación', act_cardio_training: 'Cardio',
    act_yoga: 'Yoga', act_pilates: 'Pilates', act_fitness_equipment: 'Máquina fitness', act_elliptical: 'Elíptica',
    act_stair_climbing: 'Escaleras', act_rowing: 'Remo', act_indoor_rowing: 'Remo indoor',
    act_skiing: 'Esquí', act_backcountry_skiing: 'Esquí de montaña', act_snowboarding: 'Snowboard',
    act_tennis: 'Tenis', act_golf: 'Golf', act_surfing: 'Surf', act_kayaking: 'Kayak',
    act_sup: 'Paddle surf', act_other: 'Otro',
    hrv_balanced: 'Equilibrado', hrv_low: 'Bajo', hrv_unbalanced: 'Desequilibrado', hrv_poor: 'Malo', hrv_unknown: 'Desconocido',
    ts_peaking: 'Pico de forma', ts_productive: 'Productivo', ts_maintaining: 'Mantenimiento', ts_recovery: 'Recuperación',
    ts_unproductive: 'Improductivo', ts_strained: 'Sobrecargado', ts_detraining: 'Desentrenamiento',
    ts_no_status: 'Sin estado', ts_unknown: 'Desconocido', ts_base: 'Construcción de base',
    rl_excellent: 'Excelente', rl_good: 'Bueno', rl_moderate: 'Moderado', rl_low: 'Bajo',
    rl_poor: 'Malo', rl_recovery: 'Recuperación', rl_high: 'Alto',
    unit_hour_short: 'h', unit_minute_short: 'min',
  },
  pt: {
    no_data: 'Sem dados disponíveis', no_route: 'Sem dados de rota',
    no_history: 'Sem histórico disponível', start: 'Início', end: 'Fim',
    of_goal: '% do objetivo',
    activity: 'Atividade', distance: 'Distância', duration: 'Duração',
    speed: 'Velocidade', pace: 'Ritmo', calories: 'Calorias',
    avg_hr: 'FC média', max_hr: 'FC máx', elevation_gain: 'Subida',
    elevation_loss: 'Descida', avg_power: 'Potência média', max_power: 'Potência máx',
    norm_power: 'Potência norm.', hr_zones: 'Zonas FC', power_zones: 'Zonas de potência',
    sleep_score: 'Pontuação sono', bedtime: 'Hora de dormir', wake_time: 'Hora de acordar',
    total: 'Total', sleep_stages: 'Fases do sono', deep_sleep: 'Sono profundo',
    light_sleep: 'Sono leve', rem_sleep: 'Sono REM', awake: 'Acordado',
    vitals: 'Medições', hrv: 'VFC', resting_hr: 'FC repouso',
    spo2: 'SpO2', respiration: 'Respiração', body_battery: 'Bateria corporal',
    hrv_status: 'Estado VFC', baseline: 'Referência', last_night: 'Ontem à noite',
    weekly_avg: 'Média semanal', five_min_peak: 'Pico 5 min',
    history: 'Histórico', days: 'dias',
    readiness: 'Prontidão', morning: 'Manhã', recovery_time: 'Tempo de recuperação',
    training_readiness: 'Prontidão treino', vo2max: 'VO2máx',
    running: 'Corrida', cycling: 'Ciclismo', lactate_threshold: 'Limiar de lactato',
    training_status: 'Estado treino', endurance: 'Resistência',
    hill_score: 'Pontuação subidas', scores: 'Pontuações',
    body_battery_highest: 'Máximo', body_battery_lowest: 'Mínimo',
    charged: 'Carregado', drained: 'Consumido',
    composition: 'Composição corporal', weight: 'Peso', bmi: 'IMC',
    body_fat: '% gordura', body_water: '% água',
    muscle_mass: 'Massa muscular', bone_mass: 'Massa óssea',
    fitness_age: 'Idade fitness', achievable: 'Alcançável',
    calendar_age: 'Idade real', metabolic_age: 'Idade metabólica',
    steps: 'Passos', yesterday: 'ontem', intensity_minutes: 'Minutos de intensidade',
    moderate: 'Moderado', vigorous: 'Intenso', active_calories: 'Ativo',
    bmr: 'TMB', total_calories: 'Total', active_time: 'Ativo', sedentary_time: 'Sedentário',
    entity_label: 'Sensor Garmin (determina a conta)',
    title_label: 'Título', map_height_label: 'Altura do mapa',
    color_label: 'Cor', history_days_label: 'Histórico (dias)',
    sections: 'Secções', show_map: 'Mapa', show_stats: 'Estatísticas',
    show_power: 'Potência', show_hr_zones: 'Zonas FC',
    show_pwr_zones: 'Zonas de potência', show_score: 'Pontuação e tempos',
    show_stages: 'Fases do sono', show_vitals: 'Medições (VFC, SpO2, ...)',
    show_status: 'Estado e referência', show_history: 'Gráfico histórico',
    show_readiness: 'Prontidão treino', show_vo2max: 'VO2máx',
    show_scores: 'Pontuações (resistência, subidas)',
    show_body_battery: 'Bateria corporal', show_composition: 'Composição corporal',
    show_fitness_age: 'Idade fitness', show_steps: 'Passos',
    show_intensity: 'Minutos de intensidade', show_calories: 'Calorias e atividade',
    sensors_title: 'Sensores', sensors_only_low: 'Apenas bateria baixa/crítica',
    sensors_last_conn: 'Última ligação', sensors_none: 'Nenhum sensor encontrado',
    sensors_entity_label: 'Entidade sensor',
    title_activity: 'Última atividade', title_sleep: 'Sono', title_hrv: 'VFC',
    title_training: 'Treino', title_body: 'Corpo', title_summary: 'Atividade diária', title_sensors: 'Sensores',
    zone_recovery: 'Recuperação', zone_aerobic: 'Aeróbico', zone_tempo: 'Tempo', zone_threshold: 'Limiar',
    zone_active_recovery: 'Recuperação ativa', zone_endurance: 'Resistência',
    act_road_biking: 'Ciclismo de estrada', act_cycling: 'Ciclismo', act_gravel_cycling: 'Gravel',
    act_mountain_biking: 'Mountain bike', act_indoor_cycling: 'Ciclismo indoor', act_virtual_ride: 'Ciclismo virtual',
    act_e_bike: 'Bicicleta elétrica', act_e_bike_mountain: 'E-bike montanha', act_recumbent_cycling: 'Bicicleta reclinada',
    act_running: 'Corrida', act_trail_running: 'Trail running', act_treadmill: 'Passadeira',
    act_track_running: 'Atletismo', act_ultra_run: 'Ultra', act_obstacle_run: 'Corrida de obstáculos',
    act_walking: 'Caminhada', act_hiking: 'Caminhada', act_speed_walking: 'Marcha atlética',
    act_swimming: 'Natação', act_lap_swimming: 'Natação em piscina', act_open_water_swimming: 'Natação em águas abertas',
    act_triathlon: 'Triatlo', act_strength_training: 'Musculação', act_cardio_training: 'Cardio',
    act_yoga: 'Yoga', act_pilates: 'Pilates', act_fitness_equipment: 'Máquina fitness', act_elliptical: 'Elíptica',
    act_stair_climbing: 'Escadas', act_rowing: 'Remo', act_indoor_rowing: 'Remo indoor',
    act_skiing: 'Esqui', act_backcountry_skiing: 'Esqui de montanha', act_snowboarding: 'Snowboard',
    act_tennis: 'Ténis', act_golf: 'Golfe', act_surfing: 'Surf', act_kayaking: 'Caiaque',
    act_sup: 'Stand-up paddle', act_other: 'Outro',
    hrv_balanced: 'Equilibrado', hrv_low: 'Baixo', hrv_unbalanced: 'Desequilibrado', hrv_poor: 'Mau', hrv_unknown: 'Desconhecido',
    ts_peaking: 'Pico de forma', ts_productive: 'Produtivo', ts_maintaining: 'Manutenção', ts_recovery: 'Recuperação',
    ts_unproductive: 'Improdutivo', ts_strained: 'Sobrecarregado', ts_detraining: 'Destreino',
    ts_no_status: 'Sem estado', ts_unknown: 'Desconhecido', ts_base: 'Construção de base',
    rl_excellent: 'Excelente', rl_good: 'Bom', rl_moderate: 'Moderado', rl_low: 'Baixo',
    rl_poor: 'Mau', rl_recovery: 'Recuperação', rl_high: 'Alto',
    unit_hour_short: 'h', unit_minute_short: 'min',
  },
};

const EN_TRANSLATIONS = {
  no_data: 'No data available', no_route: 'No route data available',
  no_history: 'No history available', start: 'Start', end: 'End',
  of_goal: '% of goal',
  activity: 'Activity', distance: 'Distance', duration: 'Duration',
  speed: 'Speed', pace: 'Pace', calories: 'Calories',
  avg_hr: 'Avg HR', max_hr: 'Max HR', elevation_gain: 'Elevation gain',
  elevation_loss: 'Elevation loss', avg_power: 'Avg power', max_power: 'Max power',
  norm_power: 'Norm. power', hr_zones: 'Heart rate zones', power_zones: 'Power zones',
  sleep_score: 'Sleep score', bedtime: 'Bedtime', wake_time: 'Wake time',
  total: 'Total', sleep_stages: 'Sleep stages', deep_sleep: 'Deep sleep',
  light_sleep: 'Light sleep', rem_sleep: 'REM sleep', awake: 'Awake',
  vitals: 'Vitals', hrv: 'HRV', resting_hr: 'Resting HR',
  spo2: 'SpO2', respiration: 'Respiration', body_battery: 'Body Battery',
  hrv_status: 'HRV Status', baseline: 'Baseline', last_night: 'Last night',
  weekly_avg: 'Weekly avg', five_min_peak: '5-min peak',
  history: 'History', days: 'days',
  readiness: 'Readiness', morning: 'Morning', recovery_time: 'Recovery time',
  training_readiness: 'Training readiness', vo2max: 'VO2max',
  running: 'Running', cycling: 'Cycling', lactate_threshold: 'Lactate threshold',
  training_status: 'Training status', endurance: 'Endurance',
  hill_score: 'Hill score', scores: 'Scores',
  body_battery_highest: 'Highest', body_battery_lowest: 'Lowest',
  charged: 'Charged', drained: 'Drained',
  composition: 'Body composition', weight: 'Weight', bmi: 'BMI',
  body_fat: 'Body fat', body_water: 'Body water',
  muscle_mass: 'Muscle mass', bone_mass: 'Bone mass',
  fitness_age: 'Fitness age', achievable: 'Achievable',
  calendar_age: 'Calendar age', metabolic_age: 'Metabolic age',
  steps: 'Steps', yesterday: 'yesterday', intensity_minutes: 'Intensity minutes',
  moderate: 'Moderate', vigorous: 'Vigorous', active_calories: 'Active',
  bmr: 'BMR', total_calories: 'Total', active_time: 'Active', sedentary_time: 'Sedentary',
  entity_label: 'Garmin sensor (determines the account)',
  title_label: 'Title', map_height_label: 'Map height',
  color_label: 'Color', history_days_label: 'History (days)',
  sections: 'Sections', show_map: 'Map', show_stats: 'Statistics',
  show_power: 'Power', show_hr_zones: 'Heart rate zones',
  show_pwr_zones: 'Power zones', show_score: 'Score & times',
  show_stages: 'Sleep stages', show_vitals: 'Vitals (HRV, SpO2, ...)',
  show_status: 'Status & baseline', show_history: 'History chart',
  show_readiness: 'Training readiness', show_vo2max: 'VO2max',
  show_scores: 'Scores (endurance, hill)',
  show_body_battery: 'Body battery', show_composition: 'Body composition',
  show_fitness_age: 'Fitness age', show_steps: 'Steps',
  show_intensity: 'Intensity minutes', show_calories: 'Calories & activity',
  sensors_title: 'Sensors', sensors_only_low: 'Only low/critical battery',
  sensors_last_conn: 'Last connection', sensors_none: 'No sensors found',
  sensors_entity_label: 'Sensor entity',
  title_activity: 'Last activity', title_sleep: 'Sleep', title_hrv: 'HRV',
  title_training: 'Training', title_body: 'Body', title_summary: 'Daily activity', title_sensors: 'Sensors',
  zone_recovery: 'Recovery', zone_aerobic: 'Aerobic', zone_tempo: 'Tempo', zone_threshold: 'Threshold',
  zone_active_recovery: 'Active recovery', zone_endurance: 'Endurance',
  act_road_biking: 'Road cycling', act_cycling: 'Cycling', act_gravel_cycling: 'Gravel cycling',
  act_mountain_biking: 'Mountain biking', act_indoor_cycling: 'Indoor cycling', act_virtual_ride: 'Virtual ride',
  act_e_bike: 'E-bike', act_e_bike_mountain: 'E-bike mountain', act_recumbent_cycling: 'Recumbent cycling',
  act_running: 'Running', act_trail_running: 'Trail running', act_treadmill: 'Treadmill running',
  act_track_running: 'Track running', act_ultra_run: 'Ultra run', act_obstacle_run: 'Obstacle run',
  act_walking: 'Walking', act_hiking: 'Hiking', act_speed_walking: 'Speed walking',
  act_swimming: 'Swimming', act_lap_swimming: 'Lap swimming', act_open_water_swimming: 'Open water swimming',
  act_triathlon: 'Triathlon', act_strength_training: 'Strength training', act_cardio_training: 'Cardio training',
  act_yoga: 'Yoga', act_pilates: 'Pilates', act_fitness_equipment: 'Fitness equipment', act_elliptical: 'Elliptical',
  act_stair_climbing: 'Stair climbing', act_rowing: 'Rowing', act_indoor_rowing: 'Indoor rowing',
  act_skiing: 'Skiing', act_backcountry_skiing: 'Backcountry skiing', act_snowboarding: 'Snowboarding',
  act_tennis: 'Tennis', act_golf: 'Golf', act_surfing: 'Surfing', act_kayaking: 'Kayaking',
  act_sup: 'Stand-up paddleboarding', act_other: 'Other',
  hrv_balanced: 'Balanced', hrv_low: 'Low', hrv_unbalanced: 'Unbalanced', hrv_poor: 'Poor', hrv_unknown: 'Unknown',
  ts_peaking: 'Peaking', ts_productive: 'Productive', ts_maintaining: 'Maintaining', ts_recovery: 'Recovery',
  ts_unproductive: 'Unproductive', ts_strained: 'Strained', ts_detraining: 'Detraining',
  ts_no_status: 'No status', ts_unknown: 'Unknown', ts_base: 'Base',
  rl_excellent: 'Excellent', rl_good: 'Good', rl_moderate: 'Moderate', rl_low: 'Low',
  rl_poor: 'Poor', rl_recovery: 'Recovery', rl_high: 'High',
  unit_hour_short: 'h', unit_minute_short: 'm',
};

function t(hass, key) {
  const lang = (hass?.locale?.language || 'en').slice(0, 2).toLowerCase();
  return (TRANSLATIONS[lang]?.[key]) ?? EN_TRANSLATIONS[key] ?? key;
}


function editorStyles() {
  return `<style>
    .editor{display:flex;flex-direction:column;gap:16px;padding:16px}
    .section-header{font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.05em;color:var(--secondary-text-color);padding:4px 0 2px;border-top:1px solid var(--divider-color);margin-top:4px}
    label{font-size:12px;color:var(--secondary-text-color);margin-bottom:4px;display:block}
    ha-selector{width:100%;display:block}
    .field input{width:100%;box-sizing:border-box;padding:8px 12px;border-radius:4px;border:1px solid var(--divider-color);background:var(--card-background-color);color:var(--primary-text-color);font-size:14px;font-family:inherit}
    .field input:focus{outline:none;border-color:var(--primary-color)}
    .toggle-row{display:flex;align-items:center;justify-content:space-between;padding:4px 0}
    .toggle-label{font-size:13px;color:var(--primary-text-color)}
  </style>`;
}
function renderToggle(id, label, checked) {
  return `<div class="toggle-row"><span class="toggle-label">${label}</span><ha-switch id="${id}" ${checked?'checked':''}></ha-switch></div>`;
}
function bindToggle(root, id, config, fireChange) {
  const el=root.getElementById(id); if(!el)return;
  el.addEventListener('change',e=>{config[id]=e.target.checked;fireChange();});
}


const HR_ZONE_COLORS    = ['#6ec6f5', '#6bcb77', '#ffd166', '#f4845f', '#e63946'];
const POWER_ZONE_COLORS = ['#b0b0b0', '#6bcb77', '#6ec6f5', '#ffd166', '#f4845f'];
function hrZoneLabels(hass)    { return [`Z1 ${t(hass,'zone_recovery')}`,`Z2 ${t(hass,'zone_aerobic')}`,`Z3 ${t(hass,'zone_tempo')}`,`Z4 ${t(hass,'zone_threshold')}`,`Z5 VO2max`]; }
function pwrZoneLabels(hass)   { return [`Z1 ${t(hass,'zone_active_recovery')}`,`Z2 ${t(hass,'zone_endurance')}`,`Z3 ${t(hass,'zone_tempo')}`,`Z4 ${t(hass,'zone_threshold')}`,`Z5 VO2max`]; }

const ACTIVITY_TYPE_ICON = {
  road_biking:'mdi:bike', cycling:'mdi:bike', gravel_cycling:'mdi:bike',
  mountain_biking:'mdi:bike', indoor_cycling:'mdi:bike-fast', virtual_ride:'mdi:bike',
  e_bike_fitness:'mdi:bicycle-electric', e_bike_mountain:'mdi:bicycle-electric',
  running:'mdi:run', trail_running:'mdi:run', treadmill_running:'mdi:run',
  track_running:'mdi:run', ultra_run:'mdi:run',
  walking:'mdi:walk', hiking:'mdi:hiking', casual_walking:'mdi:walk', speed_walking:'mdi:walk',
  swimming:'mdi:swim', lap_swimming:'mdi:swim', open_water_swimming:'mdi:swim',
  triathlon:'mdi:triathlon',
  strength_training:'mdi:weight-lifter', cardio_training:'mdi:heart-pulse',
  yoga:'mdi:yoga', rowing:'mdi:rowing', indoor_rowing:'mdi:rowing',
  skiing:'mdi:ski', snowboarding:'mdi:snowboard',
};

function activityIcon(typeKey) {
  return ACTIVITY_TYPE_ICON[typeKey] || 'mdi:run';
}

const ACTIVITY_TYPE_KEYS = {
  road_biking:'act_road_biking', cycling:'act_cycling', gravel_cycling:'act_gravel_cycling',
  mountain_biking:'act_mountain_biking', indoor_cycling:'act_indoor_cycling', virtual_ride:'act_virtual_ride',
  e_bike_fitness:'act_e_bike', e_bike_mountain:'act_e_bike_mountain', recumbent_cycling:'act_recumbent_cycling',
  running:'act_running', trail_running:'act_trail_running', treadmill_running:'act_treadmill',
  track_running:'act_track_running', ultra_run:'act_ultra_run', obstacle_run:'act_obstacle_run',
  walking:'act_walking', hiking:'act_hiking', casual_walking:'act_walking', speed_walking:'act_speed_walking',
  swimming:'act_swimming', lap_swimming:'act_lap_swimming', open_water_swimming:'act_open_water_swimming',
  triathlon:'act_triathlon', strength_training:'act_strength_training', cardio_training:'act_cardio_training',
  yoga:'act_yoga', pilates:'act_pilates', fitness_equipment:'act_fitness_equipment', elliptical:'act_elliptical',
  stair_climbing:'act_stair_climbing', rowing:'act_rowing', indoor_rowing:'act_indoor_rowing',
  skiing:'act_skiing', backcountry_skiing:'act_backcountry_skiing', snowboarding:'act_snowboarding',
  tennis:'act_tennis', golf:'act_golf', surfing:'act_surfing', kayaking:'act_kayaking',
  stand_up_paddleboarding:'act_sup', other:'act_other',
};

function translateActivityType(k, hass) {
  const key = ACTIVITY_TYPE_KEYS[k];
  if (key) return t(hass, key);
  return k?.replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase()) ?? '';
}

function routeEntityId(id) {
  if (!id) return null;
  const s = id.match(/_(\d+)$/);
  const b = s ? id.slice(0,-s[0].length) : id;
  return b + '_route' + (s ? s[0] : '');
}






class GarminActivityCardEditor extends HTMLElement {
  constructor() { super(); this.attachShadow({mode:'open'}); this._config={}; this._hass=null; }

  set hass(hass) { this._hass=hass; const s=this.shadowRoot.getElementById('entity'); if(s)s.hass=hass; }

  setConfig(config) { this._config={...config}; this._render(); }

  _render() {
    const c = this._config;
    const v = (k,d) => c[k]!==undefined ? c[k] : d;

    this.shadowRoot.innerHTML = editorStyles() + `
      <div class="editor">
        <div><label>${t(this._hass,'entity_label')}</label><ha-selector id="entity"></ha-selector></div>
        <div class="field"><label>${t(this._hass,'title_label')}</label><input id="title" type="text" placeholder="${esc(t(this._hass,'title_activity'))}" value="${esc(v('title',''))}" /></div>
        <div class="field"><label>${t(this._hass,'map_height_label')}</label><input id="map_height" type="text" value="${esc(v('map_height','300px'))}" /></div>
        <div class="field"><label>${t(this._hass,'color_label')}</label><input id="color" type="text" value="${esc(v('color','#2d5bff'))}" /></div>
        <div class="section-header">${t(this._hass,'sections')}</div>
        ${renderToggle('show_map',      t(this._hass,'show_map'),      v('show_map',true))}
        ${renderToggle('show_stats',    t(this._hass,'show_stats'),    v('show_stats',true))}
        ${renderToggle('show_power',    t(this._hass,'show_power'),    v('show_power',true))}
        ${renderToggle('show_hr_zones', t(this._hass,'show_hr_zones'), v('show_hr_zones',true))}
        ${renderToggle('show_pwr_zones',t(this._hass,'show_pwr_zones'),v('show_pwr_zones',true))}
      </div>`;

    const sel = this.shadowRoot.getElementById('entity');
    sel.hass=this._hass; sel.selector={entity:{integration:'garmin_connect',domain:'sensor'}}; sel.value=c.entity||''; sel.label='Entiteit';
    sel.addEventListener('value-changed', e => { this._config={...this._config,entity:e.detail.value}; this._fireChange(); });

    for (const id of ['title','map_height','color']) {
      this.shadowRoot.getElementById(id).addEventListener('input', e => { this._config={...this._config,[id]:e.target.value}; this._fireChange(); });
    }
    for (const id of ['show_map','show_stats','show_power','show_hr_zones','show_pwr_zones']) {
      bindToggle(this.shadowRoot, id, this._config, () => this._fireChange());
    }
  }

  _fireChange() { this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:this._config}})); }
}



class GarminActivityCard extends HTMLElement {
  constructor() {
    super(); this.attachShadow({mode:'open'});
    this._hass=null; this._config=null; this._map=null; this._tileLayer=null;
    this._tokenRefreshInterval=null; this._polyline=null; this._initPending=false;
    this._lastPolylineKey=null; this._lastActivityKey=null;
  }

  setConfig(config) {
    if (!config.entity) throw new Error('entity is required');
    this._config = { title:'', map_height:'300px', color:'#2d5bff', weight:4,
      show_map:true, show_stats:true, show_power:true, show_hr_zones:true, show_pwr_zones:true, ...config };
  }

  set hass(hass) {
    this._hass=hass; if(!this._config)return;
    const routeState    = hass.states[routeEntityId(this._config.entity)];
    const activityState = hass.states[this._config.entity];
    const polylineKey   = routeState?.last_changed ?? null;
    const activityKey   = activityState?.last_changed ?? null;
    const polylineChanged = polylineKey!==this._lastPolylineKey;
    const activityChanged = activityKey!==this._lastActivityKey;
    if (!polylineChanged&&!activityChanged) return;
    this._lastPolylineKey=polylineKey; this._lastActivityKey=activityKey;
    if (polylineChanged) { this._map=null; this._polyline=null; }
    this._render(activityState, routeState);
  }

  connectedCallback() {
    if (this._hass&&this._config) {
      this._map=null; this._polyline=null; this._lastPolylineKey=null; this._lastActivityKey=null;
      this._render(this._hass.states[this._config.entity], this._hass.states[routeEntityId(this._config.entity)]);
    }
  }

  disconnectedCallback() { this._teardownMap(); }

  _teardownMap() {
    clearInterval(this._tokenRefreshInterval); this._tokenRefreshInterval=null;
    if (this._map) { this._map.remove(); this._map=null; this._tileLayer=null; this._polyline=null; }
  }

  _render(activityState, routeState) {
    const hass  = this._hass;
    const cfg   = this._config;
    const attrs = activityState?.attributes ?? {};
    const activityName = activityState?.state || attrs.activityName || t(hass,'activity');
    const activityType = attrs.activityType || '';
    const cycling      = isCycling(activityType);
    const color        = esc(cfg.color);
    const typeLabel    = translateActivityType(activityType, hass);

    const statsHtml = cfg.show_stats !== false ? `
      <div class="stats">${[
        {icon:'mdi:map-marker-distance', label:t(hass,'distance'),   value:fmtDistance(attrs.distance)},
        {icon:'mdi:timer-outline',       label:t(hass,'duration'),      value:fmtDuration(attrs.duration)},
        cycling?{icon:'mdi:speedometer',label:t(hass,'speed'),  value:fmtSpeed(attrs.averageSpeed)}
               :{icon:'mdi:run-fast',   label:t(hass,'pace'),     value:fmtPace(attrs.averageSpeed)},
        {icon:'mdi:fire',               label:t(hass,'calories'), value:fmtCal(attrs.calories)},
        {icon:'mdi:heart-pulse',        label:t(hass,'avg_hr'),   value:fmtHR(attrs.averageHR)},
        {icon:'mdi:heart',              label:t(hass,'max_hr'),    value:fmtHR(attrs.maxHR)},
        {icon:'mdi:elevation-rise',     label:t(hass,'elevation_gain'),  value:fmtElev(attrs.elevationGain)},
        {icon:'mdi:elevation-decline',  label:t(hass,'elevation_loss'),    value:fmtElev(attrs.elevationLoss)},
      ].map(s=>`<div class="stat"><ha-icon icon="${s.icon}"></ha-icon><span class="value">${s.value}</span><span class="label">${s.label}</span></div>`).join('')}
      </div>` : '';

    const hasPower = attrs.avgPower!=null||attrs.maxPower!=null||attrs.normPower!=null;
    const powerHtml = cfg.show_power!==false && hasPower ? `
      <div class="stats power-stats">
        <div class="stat"><ha-icon icon="mdi:lightning-bolt"></ha-icon><span class="value">${fmtWatt(attrs.avgPower)}</span><span class="label">${t(hass,'avg_power')}</span></div>
        <div class="stat"><ha-icon icon="mdi:lightning-bolt-circle"></ha-icon><span class="value">${fmtWatt(attrs.maxPower)}</span><span class="label">${t(hass,'max_power')}</span></div>
        <div class="stat"><ha-icon icon="mdi:chart-bell-curve"></ha-icon><span class="value">${fmtWatt(attrs.normPower)}</span><span class="label">${t(hass,'norm_power')}</span></div>
      </div>` : '';

    const hrTimes = [1,2,3,4,5].map(i=>attrs[`hrTimeInZone_${i}`]??0);
    const hrZonesHtml = cfg.show_hr_zones!==false && hrTimes.some(t=>t>0) ? `
      <div class="section-title">${t(hass,'hr_zones')}</div>
      <div class="zones-wrap">${zonesHtml(hrTimes,HR_ZONE_COLORS,hrZoneLabels(hass))}</div>` : '';

    const pwTimes = [1,2,3,4,5].map(i=>attrs[`powerTimeInZone_${i}`]??0);
    const pwZonesHtml = cfg.show_pwr_zones!==false && pwTimes.some(t=>t>0) ? `
      <div class="section-title">${t(hass,'power_zones')}</div>
      <div class="zones-wrap">${zonesHtml(pwTimes,POWER_ZONE_COLORS,pwrZoneLabels(hass))}</div>` : '';

    const polylineData = routeState?.attributes?.polyline;
    const hasRoute = Array.isArray(polylineData)&&polylineData.length>0;
    const mapSection = cfg.show_map===false ? '' : hasRoute
      ? `<div id="map" style="height:${esc(cfg.map_height)};width:100%;"></div>`
      : `<div class="no-route">${t(hass,'no_route')}</div>`;

    this.shadowRoot.innerHTML = `
      <ha-card>
        <div class="card-header"><ha-icon icon="${activityIcon(activityType)}"></ha-icon><span>${esc(cfg.title||t(hass,'title_activity'))}</span></div>
        <div class="activity-name">${esc(activityName)}${typeLabel?' · '+esc(typeLabel):''}</div>
        ${mapSection}${statsHtml}${powerHtml}${hrZonesHtml}${pwZonesHtml}
      </ha-card>
      <link rel="stylesheet" href="/garmin_connect/leaflet.css" />
      <style>
        ha-card{overflow:hidden}
        .card-header{display:flex;align-items:center;gap:8px;padding:12px 16px 0;font-size:14px;font-weight:500;color:var(--secondary-text-color);text-transform:uppercase;letter-spacing:.05em}
        .activity-name{padding:4px 16px 10px;font-size:16px;font-weight:600;color:var(--primary-text-color)}
        .no-route{height:${esc(cfg.map_height)};display:flex;align-items:center;justify-content:center;color:var(--secondary-text-color);font-size:14px}
        .section-title{padding:10px 16px 4px;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.05em;color:var(--secondary-text-color);border-top:1px solid var(--divider-color)}
        .stats{display:grid;grid-template-columns:repeat(4,1fr);border-top:1px solid var(--divider-color)}
        .power-stats{grid-template-columns:repeat(3,1fr);border-top:none}
        .stat{display:flex;flex-direction:column;align-items:center;padding:12px 8px;border-right:1px solid var(--divider-color);border-bottom:1px solid var(--divider-color)}
        .stat:nth-child(4n){border-right:none}
        .power-stats .stat:nth-child(4n){border-right:1px solid var(--divider-color)}
        .power-stats .stat:nth-child(3n){border-right:none}
        .stat ha-icon{color:${color};--mdc-icon-size:20px;margin-bottom:4px}
        .value{font-size:13px;font-weight:600;color:var(--primary-text-color)}
        .label{font-size:11px;color:var(--secondary-text-color);margin-top:2px}
        .zones-wrap{padding:6px 16px 12px}
        .zone-bars{display:flex;height:12px;border-radius:6px;overflow:hidden;gap:2px;margin-bottom:8px}
        .zone-bar{border-radius:3px;min-width:2px}
        .zone-legend{display:flex;flex-direction:column;gap:4px}
        .zone-legend-item{display:flex;align-items:center;gap:6px;font-size:12px}
        .zone-dot{width:10px;height:10px;border-radius:50%;flex-shrink:0}
        .zone-legend-label{flex:1;color:var(--secondary-text-color)}
        .zone-legend-val{font-weight:600}
        .zone-pct{font-weight:400;color:var(--secondary-text-color)}
      </style>`;

    if (cfg.show_map===false||!hasRoute) return;
    const coordinates = polylineData.filter(p=>p.lat!=null&&p.lon!=null).map(p=>[p.lat,p.lon]);
    if (!coordinates.length) return;
    if (!window.L) {
      if (this._initPending) return;
      this._initPending=true;
      const script=document.createElement('script'); script.src='/garmin_connect/leaflet.js';
      script.onload=()=>{this._initPending=false;this._initMapWhenReady(coordinates);};
      script.onerror=()=>{this._initPending=false;};
      document.head.appendChild(script);
    } else { this._initMapWhenReady(coordinates); }
  }

  _initMapWhenReady(coordinates, retries=0) {
    requestAnimationFrame(()=>{
      const el=this.shadowRoot.getElementById('map');
      if (!el||!window.L) return;
      if (el.offsetWidth===0||el.offsetHeight===0) { if(retries<10)this._initMapWhenReady(coordinates,retries+1); return; }
      this._initMap(coordinates);
    });
  }

  _initMap(coordinates) {
    const el=this.shadowRoot.getElementById('map');
    if (!el||!window.L) return;
    this._teardownMap();
    this._map=L.map(el,{zoomControl:true,scrollWheelZoom:false});
    this._addTileLayer();
    this._polyline=L.polyline(coordinates,{color:this._config.color,weight:this._config.weight,opacity:0.8}).addTo(this._map);
    setTimeout(()=>{ try{ if(this._map&&this._polyline){this._map.invalidateSize();this._map.fitBounds(this._polyline.getBounds(),{padding:[20,20]});}}catch(_e){ /* ignore */ }},50);
    L.circleMarker(coordinates[0],{radius:8,color:'#4CAF50',fillColor:'#4CAF50',fillOpacity:1}).addTo(this._map).bindPopup(t(this._hass,'start'));
    L.circleMarker(coordinates[coordinates.length-1],{radius:8,color:'#F44336',fillColor:'#F44336',fillOpacity:1}).addTo(this._map).bindPopup(t(this._hass,'end'));
  }

  async _fetchMapTilesToken() {
    if (!this._hass?.connection) return null;
    try { const r=await this._hass.connection.sendMessagePromise({type:'map_tiles/access_token'}); return typeof r?.token==='string'&&r.token?r.token:null; } catch(_e){return null;}
  }

  async _addTileLayer() {
    const targetMap=this._map; const token=await this._fetchMapTilesToken(); if(this._map!==targetMap)return;
    if (token) { this._tileLayer=L.tileLayer(MAP_TILES_RASTER_PATH,{attribution:OSM_ATTRIBUTION,maxZoom:19,token}).addTo(targetMap); this._scheduleTokenRefresh(); return; }
    const DirectTileLayer=L.TileLayer.extend({createTile(coords,done){const tile=document.createElement('img');tile.referrerPolicy='strict-origin-when-cross-origin';L.DomEvent.on(tile,'load',L.Util.bind(this._tileOnLoad,this,done,tile));L.DomEvent.on(tile,'error',L.Util.bind(this._tileOnError,this,done,tile));tile.alt='';tile.setAttribute('role','presentation');tile.src=this.getTileUrl(coords);return tile;}});
    this._tileLayer=new DirectTileLayer(OSM_DIRECT_URL,{attribution:OSM_ATTRIBUTION,maxZoom:19}).addTo(targetMap);
  }

  _scheduleTokenRefresh() {
    clearInterval(this._tokenRefreshInterval);
    this._tokenRefreshInterval=setInterval(async()=>{ const token=await this._fetchMapTilesToken(); if(token&&this._tileLayer){this._tileLayer.options.token=token;this._tileLayer.redraw();}},MAP_TILES_TOKEN_REFRESH_MS);
  }

  getCardSize() { return 8; }
  static getConfigElement() { return document.createElement('garmin-activity-card-editor'); }
  static getStubConfig() { return {entity:'sensor.garmin_connect_last_activity',title:''}; }
}


function garminEntitySuggestion(hass, entityId, cardType, titleKey, entitySuffix) {
  if (!entityId.startsWith('sensor.')) return null;
  if (!entityId.includes('garmin_connect')) return null;
  const knownSuffixes = [
    'last_activity', 'connected_sensors',
    'sleep_score', 'deep_sleep_duration', 'light_sleep_duration', 'rem_sleep_duration',
    'awake_sleep_duration', 'total_sleep_duration', 'bedtime', 'wake_time',
    'hrv_last_night_average', 'avg_spo2', 'avg_sleep_respiration',
    'body_battery_most_recent', 'resting_heart_rate',
    'hrv_status', 'hrv_weekly_average', 'hrv_last_night_average',
    'hrv_last_night_5_min_high', 'hrv_baseline',
    'training_readiness', 'morning_training_readiness', 'recovery_time',
    'training_status', 'vo2max_cycling', 'vo2max_running',
    'lactate_threshold_heart_rate', 'endurance_score', 'hill_score',
    'body_battery', 'weight', 'bmi', 'body_fat_percentage',
    'body_water_percentage', 'muscle_mass', 'bone_mass', 'fitness_age',
    'steps', 'steps_goal', 'intensity_minutes_goal',
    'moderate_intensity_minutes', 'vigorous_intensity_minutes',
    'active_calories', 'bmr_calories', 'total_calories',
    'active_time', 'sedentary_time',
    '7_day_average_resting_heart_rate',
  ].sort((a,b) => b.length - a.length);
  let prefix = null;
  for (const suffix of knownSuffixes) {
    if (entityId.endsWith('_' + suffix)) {
      prefix = entityId.slice(0, -(suffix.length + 1));
      break;
    }
  }
  if (!prefix) return null;
  const lang = (hass?.locale?.language || 'en').slice(0, 2).toLowerCase();
  const title = (TRANSLATIONS[lang]?.[titleKey]) ?? EN_TRANSLATIONS[titleKey] ?? titleKey;
  const entity = `${prefix}_${entitySuffix}`;
  return [{ label: title, config: { type: `custom:${cardType}`, entity, title } }];
}

customElements.define('garmin-activity-card-editor',GarminActivityCardEditor);
if (!customElements.get('garmin-activity-card')) {
  customElements.define('garmin-activity-card',GarminActivityCard);
  window.customCards=window.customCards||[];
  window.customCards.push({type:'garmin-activity-card',name:'Garmin Activity Card',description:'Last activity with route map, stats, power and HR/power zones',
    getEntitySuggestion:(hass,entityId)=>garminEntitySuggestion(hass,entityId,'garmin-activity-card','activity','last_activity')});
  console.info('%c GARMIN-ACTIVITY-CARD %c v'+VERSION+' ','background:#2d5bff;color:white;','');
}
const SLEEP_COLORS = { deep:'#3a5fc8', light:'#6ec6f5', rem:'#9b59b6', awake:'#f4845f' };

const SLEEP_ENTITY_SUFFIXES = {
  sleep_score:'sleep_score', deep_sleep:'deep_sleep', light_sleep:'light_sleep',
  rem_sleep:'rem_sleep', awake_sleep:'awake_time', total_sleep_duration:'total_sleep_duration',
  bedtime:'bedtime', wake_time:'wake_time', hrv_last_night_avg:'hrv_last_night_average',
  avg_spo2:'average_spo2', avg_sleep_respiration:'average_sleep_respiration',
  body_battery_most_recent:'body_battery', resting_heart_rate:'resting_heart_rate',
};

function sleepEntityPrefix(entityId) {
  if (!entityId) return null;
  for (const suffix of Object.values(SLEEP_ENTITY_SUFFIXES)) {
    const m = entityId.match(new RegExp(`^(sensor\\.(?:\\w+_)?garmin_connect(?:_\\w+)?)_${suffix}$`));
    if (m) return m[1];
  }
  const m = entityId.match(/^(sensor\.(?:\w+_)?garmin_connect(?:_\w+)?)_/);
  return m ? m[1] : null;
}

function sleepEntity(prefix, key) { return `${prefix}_${SLEEP_ENTITY_SUFFIXES[key]??key}`; }

function stagesHtml(hass, deep, light, rem, awake) {
  const stages=[{label:t(hass,'deep_sleep'),val:deep,color:SLEEP_COLORS.deep},{label:t(hass,'light_sleep'),val:light,color:SLEEP_COLORS.light},{label:t(hass,'rem_sleep'),val:rem,color:SLEEP_COLORS.rem},{label:t(hass,'awake'),val:awake,color:SLEEP_COLORS.awake}].filter(s=>s.val>0);
  const total=stages.reduce((a,s)=>a+s.val,0);
  if (!total) return '';
  const bars=stages.map(s=>`<div class="stage-bar" style="flex:${s.val};background:${s.color}" title="${s.label}: ${fmtMinutes(s.val, hass)}"></div>`).join('');
  const legend=stages.map(s=>`<div class="stage-legend-item"><span class="stage-dot" style="background:${s.color}"></span><span class="stage-label">${s.label}</span><span class="stage-val">${fmtMinutes(s.val, hass)} <span class="stage-pct">${(s.val/total*100).toFixed(0)}%</span></span></div>`).join('');
  return `<div class="stage-bars">${bars}</div><div class="stage-legend">${legend}</div>`;
}


class GarminSleepCardEditor extends HTMLElement {
  constructor() { super(); this.attachShadow({mode:'open'}); this._config={}; this._hass=null; }
  set hass(hass) { this._hass=hass; const s=this.shadowRoot.getElementById('entity'); if(s)s.hass=hass; }
  setConfig(config) { this._config={...config}; this._render(); }

  _render() {
    const c=this._config;
    const v=(k,d)=>c[k]!==undefined?c[k]:d;
    const toggle=(id,label)=>`<div class="toggle-row"><span class="toggle-label">${label}</span><ha-switch id="${id}" ${v(id,true)?'checked':''}></ha-switch></div>`;

    this.shadowRoot.innerHTML = editorStyles() + `
      <div class="editor">
        <div><label>${t(this._hass,'entity_label')}</label><ha-selector id="entity"></ha-selector></div>
        <div class="field"><label>${t(this._hass,'title_label')}</label><input id="title" type="text" placeholder="${esc(t(this._hass,'title_sleep'))}" value="${esc(v('title',''))}" /></div>
        <div class="section-header">${t(this._hass,'sections')}</div>
        ${toggle('show_score',  t(this._hass,'show_score'))}
        ${toggle('show_stages', t(this._hass,'show_stages'))}
        ${toggle('show_vitals', t(this._hass,'show_vitals'))}
      </div>`;

    const sel=this.shadowRoot.getElementById('entity');
    sel.hass=this._hass; sel.selector={entity:{integration:'garmin_connect',domain:'sensor'}}; sel.value=c.entity||''; sel.label='Entiteit';
    sel.addEventListener('value-changed',e=>{this._config={...this._config,entity:e.detail.value};this._fireChange();});
    this.shadowRoot.getElementById('title').addEventListener('input',e=>{this._config={...this._config,title:e.target.value};this._fireChange();});
    for (const id of ['show_score','show_stages','show_vitals']) {
      this.shadowRoot.getElementById(id).addEventListener('change',e=>{this._config={...this._config,[id]:e.target.checked};this._fireChange();});
    }
  }

  _fireChange() { this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:this._config}})); }
}

class GarminSleepCard extends HTMLElement {
  constructor() { super(); this.attachShadow({mode:'open'}); this._hass=null; this._config=null; this._lastKey=null; }

  setConfig(config) {
    if (!config.entity) throw new Error('entity is required');
    this._config={title:'',show_score:true,show_stages:true,show_vitals:true,...config};
  }

  set hass(hass) {
    this._hass=hass; if(!this._config)return;
    const prefix=sleepEntityPrefix(this._config.entity);
    const key=['sleep_score','deep_sleep','light_sleep','rem_sleep','awake_sleep','total_sleep_duration','bedtime','wake_time','hrv_last_night_avg','avg_spo2','avg_sleep_respiration','body_battery_most_recent','resting_heart_rate']
      .map(k=>hass.states[sleepEntity(prefix,k)]?.last_changed).join('|');
    if (key===this._lastKey) return;
    this._lastKey=key; this._render(prefix);
  }

  connectedCallback() { if(this._hass&&this._config){this._lastKey=null;this._render(sleepEntityPrefix(this._config.entity));} }

  _render(prefix) {
    const hass=this._hass;
    const cfg=this._config;
    const score      =stateNum(hass,sleepEntity(prefix,'sleep_score'));
    const deep       =stateNum(hass,sleepEntity(prefix,'deep_sleep'));
    const light      =stateNum(hass,sleepEntity(prefix,'light_sleep'));
    const rem        =stateNum(hass,sleepEntity(prefix,'rem_sleep'));
    const awake      =stateNum(hass,sleepEntity(prefix,'awake_sleep'));
    const totalSleep =stateNum(hass,sleepEntity(prefix,'total_sleep_duration'));
    const bedtime    =stateStr(hass,sleepEntity(prefix,'bedtime'));
    const wakeTime   =stateStr(hass,sleepEntity(prefix,'wake_time'));
    const hrv        =stateNum(hass,sleepEntity(prefix,'hrv_last_night_avg'));
    const spo2       =stateNum(hass,sleepEntity(prefix,'avg_spo2'));
    const resp       =stateNum(hass,sleepEntity(prefix,'avg_sleep_respiration'));
    const bb         =stateNum(hass,sleepEntity(prefix,'body_battery_most_recent'));
    const rhr        =stateNum(hass,sleepEntity(prefix,'resting_heart_rate'));

    const scoreSection = cfg.show_score!==false ? `
      <div class="top">
        ${score!=null?`<div class="score-ring" style="--score-color:${sleepScoreColor(score)}"><span class="score-val">${Math.round(score)}</span><span class="score-label">${t(hass,'sleep_score')}</span></div>`:''}
        <div class="times">
          <div class="time-item"><ha-icon icon="mdi:weather-night"></ha-icon><span class="time-val">${fmtTime(bedtime)}</span><span class="time-label">${t(hass,'bedtime')}</span></div>
          <div class="time-item total"><ha-icon icon="mdi:sleep"></ha-icon><span class="time-val">${fmtMinutes(totalSleep, hass)}</span><span class="time-label">${t(hass,'total')}</span></div>
          <div class="time-item"><ha-icon icon="mdi:weather-sunny"></ha-icon><span class="time-val">${fmtTime(wakeTime)}</span><span class="time-label">${t(hass,'wake_time')}</span></div>
        </div>
      </div>` : '';

    const stages=stagesHtml(hass,deep,light,rem,awake);
    const stagesSection = cfg.show_stages!==false && stages ? `
      <div class="section-title">${t(hass,'sleep_stages')}</div><div class="stages-wrap">${stages}</div>` : '';

    const vitals=[
      hrv !=null?{icon:'mdi:heart-pulse',     label:t(hass,'hrv'),         value:Math.round(hrv)+' ms'}:null,
      rhr !=null?{icon:'mdi:heart',           label:t(hass,'resting_hr'),      value:Math.round(rhr)+' bpm'}:null,
      spo2!=null?{icon:'mdi:blood-bag',       label:t(hass,'spo2'),         value:Math.round(spo2)+' %'}:null,
      resp!=null?{icon:'mdi:lungs',           label:t(hass,'respiration'),   value:resp.toFixed(1)+' /min'}:null,
      bb  !=null?{icon:'mdi:battery-charging',label:t(hass,'body_battery'), value:Math.round(bb)+' %'}:null,
    ].filter(Boolean);
    const vitalsSection = cfg.show_vitals!==false && vitals.length ? `
      <div class="section-title">${t(hass,'vitals')}</div>
      <div class="stats" style="grid-template-columns:repeat(${Math.min(vitals.length,3)},1fr)">
        ${vitals.map(s=>`<div class="stat"><ha-icon icon="${s.icon}"></ha-icon><span class="value">${s.value}</span><span class="label">${s.label}</span></div>`).join('')}
      </div>` : '';

    this.shadowRoot.innerHTML = `
      <ha-card>
        <div class="card-header"><ha-icon icon="mdi:sleep"></ha-icon><span>${esc(cfg.title||t(hass,'title_sleep'))}</span></div>
        ${scoreSection}${stagesSection}${vitalsSection}
      </ha-card>
      <style>
        ha-card{overflow:hidden}
        .card-header{display:flex;align-items:center;gap:8px;padding:12px 16px 0;font-size:14px;font-weight:500;color:var(--secondary-text-color);text-transform:uppercase;letter-spacing:.05em}
        .top{display:flex;align-items:center;gap:16px;padding:12px 16px}
        .score-ring{flex-shrink:0;width:72px;height:72px;border-radius:50%;border:4px solid var(--score-color);display:flex;flex-direction:column;align-items:center;justify-content:center}
        .score-val{font-size:22px;font-weight:700;color:var(--score-color);line-height:1}
        .score-label{font-size:9px;color:var(--secondary-text-color);text-transform:uppercase}
        .times{display:flex;flex:1;justify-content:space-around}
        .time-item{display:flex;flex-direction:column;align-items:center;gap:2px}
        .time-item ha-icon{color:var(--secondary-text-color);--mdc-icon-size:18px}
        .time-val{font-size:15px;font-weight:600;color:var(--primary-text-color)}
        .time-item.total .time-val{font-size:17px;color:var(--primary-color)}
        .time-label{font-size:11px;color:var(--secondary-text-color)}
        .section-title{padding:6px 16px 4px;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.05em;color:var(--secondary-text-color);border-top:1px solid var(--divider-color)}
        .stages-wrap{padding:6px 16px 12px}
        .stage-bars{display:flex;height:12px;border-radius:6px;overflow:hidden;gap:2px;margin-bottom:8px}
        .stage-bar{border-radius:3px;min-width:2px}
        .stage-legend{display:flex;flex-direction:column;gap:4px}
        .stage-legend-item{display:flex;align-items:center;gap:6px;font-size:12px}
        .stage-dot{width:10px;height:10px;border-radius:50%;flex-shrink:0}
        .stage-label{flex:1;color:var(--secondary-text-color)}
        .stage-val{font-weight:600}
        .stage-pct{font-weight:400;color:var(--secondary-text-color)}
        .stats{display:grid;border-top:1px solid var(--divider-color)}
        .stat{display:flex;flex-direction:column;align-items:center;padding:12px 8px;border-right:1px solid var(--divider-color);border-bottom:1px solid var(--divider-color)}
        .stat:last-child{border-right:none}
        .stat ha-icon{color:var(--primary-color);--mdc-icon-size:20px;margin-bottom:4px}
        .value{font-size:13px;font-weight:600;color:var(--primary-text-color)}
        .label{font-size:11px;color:var(--secondary-text-color);margin-top:2px}
      </style>`;
  }

  getCardSize() { return 5; }
  static getConfigElement() { return document.createElement('garmin-sleep-card-editor'); }
  static getStubConfig() { return {entity:'sensor.garmin_connect_sleep_score',title:''}; }
}

if (!customElements.get('garmin-sleep-card-editor')) customElements.define('garmin-sleep-card-editor',GarminSleepCardEditor);
if (!customElements.get('garmin-sleep-card')) {
  customElements.define('garmin-sleep-card',GarminSleepCard);
  window.customCards=window.customCards||[];
  window.customCards.push({type:'garmin-sleep-card',name:'Garmin Sleep Card',description:'Sleep score, stages, HRV, SpO2, respiration and body battery',
    getEntitySuggestion:(hass,entityId)=>garminEntitySuggestion(hass,entityId,'garmin-sleep-card','sleep_score','sleep_score')});
  console.info('%c GARMIN-SLEEP-CARD %c v'+VERSION+' ','background:#3a5fc8;color:white;','');
}
const HRV_STATUS_KEYS = { balanced:'hrv_balanced', low:'hrv_low', unbalanced:'hrv_unbalanced', poor:'hrv_poor', unknown:'hrv_unknown' };

const HRV_ENTITY_SUFFIXES = {
  hrv_status:'hrv_status', hrv_weekly_avg:'hrv_weekly_average',
  hrv_last_night_avg:'hrv_last_night_average', hrv_last_night_5min_high:'hrv_last_night_5_min_high',
  hrv_baseline:'hrv_baseline',
};

function hrvEntityPrefix(entityId) {
  if (!entityId) return null;
  for (const suffix of Object.values(HRV_ENTITY_SUFFIXES)) {
    const m=entityId.match(new RegExp(`^(sensor\\.(?:\\w+_)?garmin_connect(?:_\\w+)?)_${suffix}$`));
    if (m) return m[1];
  }
  const m=entityId.match(/^(sensor\.(?:\w+_)?garmin_connect(?:_\w+)?)_/);
  return m?m[1]:null;
}

function hrvEntity(prefix, key) { return `${prefix}_${HRV_ENTITY_SUFFIXES[key]??key}`; }



class GarminHrvCardEditor extends HTMLElement {
  constructor(){super();this.attachShadow({mode:'open'});this._config={};this._hass=null;}
  set hass(hass){this._hass=hass;const s=this.shadowRoot.getElementById('entity');if(s)s.hass=hass;}
  setConfig(config){this._config={...config};this._render();}

  _render() {
    const c=this._config;
    const v=(k,d)=>c[k]!==undefined?c[k]:d;
    const toggle=(id,label)=>`<div class="toggle-row"><span class="toggle-label">${label}</span><ha-switch id="${id}" ${v(id,true)?'checked':''}></ha-switch></div>`;

    this.shadowRoot.innerHTML = editorStyles() + `
      <div class="editor">
        <div><label>${t(this._hass,'entity_label')}</label><ha-selector id="entity"></ha-selector></div>
        <div class="field"><label>${t(this._hass,'title_label')}</label><input id="title" type="text" placeholder="${esc(t(this._hass,'title_hrv'))}" value="${esc(v('title',''))}" /></div>
        <div class="field"><label>${t(this._hass,'history_days_label')}</label><input id="history_days" type="number" value="${esc(v('history_days',30))}" min="7" max="90" /></div>
        <div class="section-header">${t(this._hass,'sections')}</div>
        ${toggle('show_status',  t(this._hass,'show_status'))}
        ${toggle('show_stats',   t(this._hass,'show_stats'))}
        ${toggle('show_history', t(this._hass,'show_history'))}
      </div>`;

    const sel=this.shadowRoot.getElementById('entity');
    sel.hass=this._hass; sel.selector={entity:{integration:'garmin_connect',domain:'sensor'}}; sel.value=c.entity||''; sel.label='Entiteit';
    sel.addEventListener('value-changed',e=>{this._config={...this._config,entity:e.detail.value};this._fireChange();});
    this.shadowRoot.getElementById('title').addEventListener('input',e=>{this._config={...this._config,title:e.target.value};this._fireChange();});
    this.shadowRoot.getElementById('history_days').addEventListener('input',e=>{this._config={...this._config,history_days:parseInt(e.target.value)};this._fireChange();});
    for (const id of ['show_status','show_stats','show_history']) {
      this.shadowRoot.getElementById(id).addEventListener('change',e=>{this._config={...this._config,[id]:e.target.checked};this._fireChange();});
    }
  }

  _fireChange(){this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:this._config}}));}
}

class GarminHrvCard extends HTMLElement {
  constructor(){super();this.attachShadow({mode:'open'});this._hass=null;this._config=null;this._lastKey=null;this._historyLoaded=false;this._historyPoints=[];}

  setConfig(config){
    if(!config.entity)throw new Error('entity is required');
    this._config={title:'',history_days:30,show_status:true,show_stats:true,show_history:true,...config};
  }

  set hass(hass){
    this._hass=hass; if(!this._config)return;
    const prefix=hrvEntityPrefix(this._config.entity);
    const key=['hrv_status','hrv_last_night_avg','hrv_weekly_avg','hrv_last_night_5min_high','hrv_baseline']
      .map(k=>hass.states[hrvEntity(prefix,k)]?.last_changed).join('|');
    if(key===this._lastKey)return;
    this._lastKey=key;
    this._render(prefix);
    const historyEntity=hrvEntity(prefix,'hrv_last_night_avg');
    if(this._config.show_history!==false&&(!this._historyLoaded||this._lastHistoryEntity!==historyEntity)){
      this._lastHistoryEntity=historyEntity; this._historyLoaded=false; this._loadHistory(historyEntity,prefix);
    }
  }

  connectedCallback(){
    if(this._hass&&this._config){
      this._lastKey=null; this._historyLoaded=false;
      const prefix=hrvEntityPrefix(this._config.entity);
      this._render(prefix);
      if(this._config.show_history!==false) this._loadHistory(hrvEntity(prefix,'hrv_last_night_avg'),prefix);
    }
  }

  async _loadHistory(entityId, prefix) {
    if (!this._hass?.connection) return;
    this._historyPoints = await loadHistory(this._hass, entityId, this._config.history_days||30);
    this._historyLoaded = true;
    this._render(prefix);
  }


  _render(prefix){
    const hass=this._hass, cfg=this._config, color='#3a5fc8';
    const statusRaw   =stateStr(hass,hrvEntity(prefix,'hrv_status'));
    const lastNight   =stateNum(hass,hrvEntity(prefix,'hrv_last_night_avg'));
    const weeklyAvg   =stateNum(hass,hrvEntity(prefix,'hrv_weekly_avg'));
    const lastNight5  =stateNum(hass,hrvEntity(prefix,'hrv_last_night_5min_high'));
    const baselineEnt =hrvEntity(prefix,'hrv_baseline');
    const balancedLow =attrNum(hass,baselineEnt,'balancedLow');
    const balancedUpper=attrNum(hass,baselineEnt,'balancedUpper');
    const lowUpper    =stateNum(hass,baselineEnt);
    const statusNl    =t(hass, HRV_STATUS_KEYS[statusRaw?.toLowerCase()]??'hrv_unknown');
    const sColor      =statusColor(statusRaw);

    const statusSection = cfg.show_status!==false ? `
      <div class="top">
        <div class="status-badge" style="--s-color:${sColor}"><span class="status-val">${esc(statusNl)}</span><span class="status-sub">${t(hass,'hrv_status')}</span></div>
        ${balancedLow!=null&&balancedUpper!=null?`<div class="baseline"><span class="baseline-label">${t(hass,'baseline')}</span><span class="baseline-range" style="color:${color}">${Math.round(balancedLow)}–${Math.round(balancedUpper)} ms</span>${lowUpper!=null?`<span class="baseline-low">min: ${Math.round(lowUpper)} ms</span>`:''}</div>`:''}
      </div>` : '';

    const statsSection = cfg.show_stats!==false ? `
      <div class="stats">
        <div class="stat"><ha-icon icon="mdi:sleep"></ha-icon><span class="value">${lastNight!=null?Math.round(lastNight)+' ms':'—'}</span><span class="label">${t(hass,'last_night')}</span></div>
        <div class="stat"><ha-icon icon="mdi:chart-line"></ha-icon><span class="value">${weeklyAvg!=null?Math.round(weeklyAvg)+' ms':'—'}</span><span class="label">${t(hass,'weekly_avg')}</span></div>
        <div class="stat"><ha-icon icon="mdi:arrow-up-bold"></ha-icon><span class="value">${lastNight5!=null?Math.round(lastNight5)+' ms':'—'}</span><span class="label">${t(hass,'five_min_peak')}</span></div>
      </div>` : '';

    const historySection = cfg.show_history!==false ? `
      <div class="section-title">${t(hass,'history')} (${cfg.history_days} ${t(hass,'days')})</div>
      <div class="chart-wrap">${buildLineChart(this._historyPoints,color,{refLines:[{type:"zone",y1:balancedLow??0,y2:balancedUpper??0,color:"#6bcb77"},{type:"zone",y1:lowUpper??0,y2:balancedLow??0,color:"#ffd166"},{type:"line",value:balancedUpper,color:"#6bcb77"},{type:"line",value:balancedLow,color:"#6bcb77"},{type:"line",value:lowUpper,color:"#ffd166"}]},`<div class="no-history">${t(hass,'no_history')}</div>`)}</div>` : '';

    this.shadowRoot.innerHTML = `
      <ha-card>
        <div class="card-header"><ha-icon icon="mdi:heart-pulse"></ha-icon><span>${esc(cfg.title||t(hass,'title_hrv'))}</span></div>
        ${statusSection}${statsSection}${historySection}
      </ha-card>
      <style>
        ha-card{overflow:hidden}
        .card-header{display:flex;align-items:center;gap:8px;padding:12px 16px 0;font-size:14px;font-weight:500;color:var(--secondary-text-color);text-transform:uppercase;letter-spacing:.05em}
        .top{display:flex;align-items:center;justify-content:space-between;padding:12px 16px}
        .status-badge{display:flex;flex-direction:column;align-items:center;background:color-mix(in srgb,var(--s-color) 15%,transparent);border:2px solid var(--s-color);border-radius:10px;padding:8px 20px}
        .status-val{font-size:18px;font-weight:700;color:var(--s-color)}
        .status-sub{font-size:10px;color:var(--secondary-text-color);text-transform:uppercase}
        .baseline{display:flex;flex-direction:column;align-items:flex-end;gap:2px}
        .baseline-label{font-size:11px;color:var(--secondary-text-color);text-transform:uppercase}
        .baseline-range{font-size:16px;font-weight:600}
        .baseline-low{font-size:11px;color:var(--secondary-text-color)}
        .stats{display:grid;grid-template-columns:repeat(3,1fr);border-top:1px solid var(--divider-color)}
        .stat{display:flex;flex-direction:column;align-items:center;padding:12px 8px;border-right:1px solid var(--divider-color);border-bottom:1px solid var(--divider-color)}
        .stat:last-child{border-right:none}
        .stat ha-icon{color:${color};--mdc-icon-size:20px;margin-bottom:4px}
        .value{font-size:13px;font-weight:600;color:var(--primary-text-color)}
        .label{font-size:11px;color:var(--secondary-text-color);margin-top:2px}
        .section-title{padding:8px 16px 4px;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.05em;color:var(--secondary-text-color);border-top:1px solid var(--divider-color)}
        .chart-wrap{padding:4px 12px 12px}
        .no-history{padding:16px;text-align:center;color:var(--secondary-text-color);font-size:13px}
      </style>`;
  }

  getCardSize(){return 6;}
  static getConfigElement(){return document.createElement('garmin-hrv-card-editor');}
  static getStubConfig(){return{entity:'sensor.garmin_connect_hrv_status',title:''};}
}

if(!customElements.get('garmin-hrv-card-editor'))customElements.define('garmin-hrv-card-editor',GarminHrvCardEditor);
if(!customElements.get('garmin-hrv-card')){
  customElements.define('garmin-hrv-card',GarminHrvCard);
  window.customCards=window.customCards||[];
  window.customCards.push({type:'garmin-hrv-card',name:'Garmin HRV Card',description:'HRV status, baseline and history chart',
    getEntitySuggestion:(hass,entityId)=>garminEntitySuggestion(hass,entityId,'garmin-hrv-card','hrv_status','hrv_status')});
  console.info('%c GARMIN-HRV-CARD %c v'+VERSION+' ','background:#3a5fc8;color:white;','');
}
const TRAINING_ENTITY_SUFFIXES = {
  training_readiness:        'training_readiness',
  morning_readiness:         'morning_training_readiness',
  recovery_time:             'recovery_time',
  training_status:           'training_status',
  vo2max:                    'vo2_max',
  vo2max_cycling:            'vo2_max_cycling',
  endurance_score:           'endurance_score',
  hill_score:                'hill_score',
  hrv_status:                'hrv_status',
  lactate_hr:                'lactate_threshold_heart_rate',
};

const TRAINING_STATUS_KEYS = {
  'peaking':        'ts_peaking',
  'productive':     'ts_productive',
  'maintaining':    'ts_maintaining',
  'recovery':       'ts_recovery',
  'unproductive':   'ts_unproductive',
  'strained':       'ts_strained',
  'detraining':     'ts_detraining',
  'no status':      'ts_no_status',
  'unknown':        'ts_unknown',
  'overreaching':   'ts_strained',
  'base':           'ts_base',
};

function trainingEntityPrefix(entityId) {
  if (!entityId) return null;
  for (const suffix of Object.values(TRAINING_ENTITY_SUFFIXES)) {
    const m = entityId.match(new RegExp(`^(sensor\\.(?:\\w+_)?garmin_connect(?:_\\w+)?)_${suffix}$`));
    if (m) return m[1];
  }
  const m = entityId.match(/^(sensor\.(?:\w+_)?garmin_connect(?:_\w+)?)_/);
  return m ? m[1] : null;
}

function te(prefix, key) { return `${prefix}_${TRAINING_ENTITY_SUFFIXES[key] ?? key}`; }




const READINESS_LEVEL_KEYS = {
  'excellent':    'rl_excellent',
  'good':         'rl_good',
  'moderate':     'rl_moderate',
  'low':          'rl_low',
  'poor':         'rl_poor',
  'recovery':     'rl_recovery',
  'high':         'rl_high',
};

function fmtRecovery(hours) {
  if (hours == null) return '—';
  const d = Math.floor(hours / 24), h = Math.round(hours % 24);
  return d > 0 ? `${d}d ${h}u` : `${hours.toFixed(1)}u`;
}

function translateLevel(level, hass) {
  if (!level) return null;
  const key = READINESS_LEVEL_KEYS[level.toLowerCase()];
  return key ? t(hass, key) : level;
}

function scoreRing(value, max, label, color) {
  const pct = Math.min(1, (value ?? 0) / max);
  const r = 28, cx = 34, cy = 34, stroke = 5;
  const circ = 2 * Math.PI * r;
  const dash = pct * circ;
  return `
    <div class="ring-wrap">
      <svg width="68" height="68" viewBox="0 0 68 68">
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--divider-color)" stroke-width="${stroke}"/>
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}"
          stroke-dasharray="${dash.toFixed(1)} ${circ.toFixed(1)}"
          stroke-linecap="round" transform="rotate(-90 ${cx} ${cy})"/>
        <text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central"
          font-size="14" font-weight="700" fill="${color}">${value != null ? Math.round(value) : '—'}</text>
      </svg>
      <span class="ring-label">${label}</span>
    </div>`;
}


class GarminTrainingCardEditor extends HTMLElement {
  constructor() { super(); this.attachShadow({mode:'open'}); this._config={}; this._hass=null; }
  set hass(hass) { this._hass=hass; const s=this.shadowRoot.getElementById('entity'); if(s)s.hass=hass; }
  setConfig(config) { this._config={...config}; this._render(); }

  _render() {
    const c=this._config, v=(k,d)=>c[k]!==undefined?c[k]:d;
    const toggle=(id,label)=>`<div class="toggle-row"><span class="toggle-label">${label}</span><ha-switch id="${id}" ${v(id,true)?'checked':''}></ha-switch></div>`;
    this.shadowRoot.innerHTML = editorStyles() + `
      <div class="editor">
        <div><label>${t(this._hass,'entity_label')}</label><ha-selector id="entity"></ha-selector></div>
        <div class="field"><label>${t(this._hass,'title_label')}</label><input id="title" type="text" placeholder="${esc(t(this._hass,'title_training'))}" value="${esc(v('title',''))}" /></div>
        <div class="section-header">${t(this._hass,'sections')}</div>
        ${toggle('show_readiness', t(this._hass,'show_readiness'))}
        ${toggle('show_vo2max',    t(this._hass,'show_vo2max'))}
        ${toggle('show_status',    t(this._hass,'training_status'))}
        ${toggle('show_scores',    t(this._hass,'show_scores'))}
      </div>`;

    const sel=this.shadowRoot.getElementById('entity');
    sel.hass=this._hass; sel.selector={entity:{integration:'garmin_connect',domain:'sensor'}}; sel.value=c.entity||''; sel.label='Entiteit';
    sel.addEventListener('value-changed',e=>{this._config={...this._config,entity:e.detail.value};this._fireChange();});
    this.shadowRoot.getElementById('title').addEventListener('input',e=>{this._config={...this._config,title:e.target.value};this._fireChange();});
    for (const id of ['show_readiness','show_vo2max','show_status','show_scores']) {
      this.shadowRoot.getElementById(id).addEventListener('change',e=>{this._config={...this._config,[id]:e.target.checked};this._fireChange();});
    }
  }
  _fireChange() { this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:this._config}})); }
}

class GarminTrainingCard extends HTMLElement {
  constructor() { super(); this.attachShadow({mode:'open'}); this._hass=null; this._config=null; this._lastKey=null; }

  setConfig(config) {
    if (!config.entity) throw new Error('entity is required');
    this._config={title:'',show_readiness:true,show_vo2max:true,show_status:true,show_scores:true,...config};
  }

  set hass(hass) {
    this._hass=hass; if(!this._config)return;
    const prefix=trainingEntityPrefix(this._config.entity);
    const key=Object.keys(TRAINING_ENTITY_SUFFIXES).map(k=>hass.states[te(prefix,k)]?.last_changed).join('|');
    if (key===this._lastKey) return;
    this._lastKey=key; this._render(prefix);
  }

  connectedCallback() { if(this._hass&&this._config){this._lastKey=null;this._render(trainingEntityPrefix(this._config.entity));} }

  _render(prefix) {
    const hass=this._hass, cfg=this._config;

    const readiness       = stateNum(hass, te(prefix,'training_readiness'));
    const readinessLevel  = attrVal(hass, te(prefix,'training_readiness'), 'level');
    const morningReady    = stateNum(hass, te(prefix,'morning_readiness'));
    // morningLevel reserved for future use
    const recoveryHours   = stateNum(hass, te(prefix,'recovery_time'));
    const statusRaw       = stateStr(hass, te(prefix,'training_status'));
    const statusNl        = t(hass, TRAINING_STATUS_KEYS[statusRaw?.toLowerCase()] ?? 'ts_unknown');
    const vo2max          = stateNum(hass, te(prefix,'vo2max'));
    const vo2maxCycling   = stateNum(hass, te(prefix,'vo2max_cycling'));
    const endurance       = stateNum(hass, te(prefix,'endurance_score'));
    const hill            = stateNum(hass, te(prefix,'hill_score'));
    const lactateHR       = stateNum(hass, te(prefix,'lactate_hr'));

    const readinessSection = cfg.show_readiness !== false ? `
      <div class="section-title">${t(hass,'training_readiness')}</div>
      <div class="rings-row">
        ${scoreRing(readiness, 100, t(hass,'readiness'), scoreColor(readiness, 100))}
        ${scoreRing(morningReady, 100, t(hass,'morning'), scoreColor(morningReady, 100))}
        <div class="recovery-block">
          <span class="recovery-val">${fmtRecovery(recoveryHours)}</span>
          <span class="recovery-label">${t(hass,'recovery_time')}</span>
          ${readinessLevel ? `<span class="level-badge">${esc(translateLevel(readinessLevel, hass))}</span>` : ''}
        </div>
      </div>` : '';

    const vo2maxSection = cfg.show_vo2max !== false ? `
      <div class="section-title">${t(hass,'vo2max')}</div>
      <div class="stats">
        <div class="stat">
          <ha-icon icon="mdi:run"></ha-icon>
          <span class="value">${vo2max != null ? vo2max.toFixed(1) : '—'}</span>
          <span class="label">${t(hass,'running')}</span>
        </div>
        <div class="stat">
          <ha-icon icon="mdi:bike"></ha-icon>
          <span class="value">${vo2maxCycling != null ? vo2maxCycling.toFixed(1) : '—'}</span>
          <span class="label">${t(hass,'cycling')}</span>
        </div>
        ${lactateHR != null ? `<div class="stat">
          <ha-icon icon="mdi:heart-pulse"></ha-icon>
          <span class="value">${Math.round(lactateHR)} bpm</span>
          <span class="label">${t(hass,'lactate_threshold')}</span>
        </div>` : ''}
      </div>` : '';

    const sColor = statusColor(statusRaw);
    const statusSection = cfg.show_status !== false ? `
      <div class="section-title">${t(hass,'training_status')}</div>
      <div class="status-row">
        <div class="status-badge" style="--s-color:${sColor}">
          <span class="status-val">${esc(statusNl)}</span>
        </div>
      </div>` : '';

    const scoresSection = cfg.show_scores !== false && (endurance != null || hill != null) ? `
      <div class="section-title">${t(hass,'scores')}</div>
      <div class="stats">
        ${endurance != null ? `<div class="stat">
          <ha-icon icon="mdi:run-fast"></ha-icon>
          <span class="value">${Math.round(endurance)}</span>
          <span class="label">${t(hass,'endurance')}</span>
        </div>` : ''}
        ${hill != null ? `<div class="stat">
          <ha-icon icon="mdi:slope-uphill"></ha-icon>
          <span class="value">${Math.round(hill)}</span>
          <span class="label">${t(hass,'hill_score')}</span>
        </div>` : ''}
      </div>` : '';

    this.shadowRoot.innerHTML = `
      <ha-card>
        <div class="card-header"><ha-icon icon="mdi:trophy-outline"></ha-icon><span>${esc(cfg.title||t(hass,'title_training'))}</span></div>
        ${readinessSection}${vo2maxSection}${statusSection}${scoresSection}
      </ha-card>
      <style>
        ha-card{overflow:hidden}
        .card-header{display:flex;align-items:center;gap:8px;padding:12px 16px 0;font-size:14px;font-weight:500;color:var(--secondary-text-color);text-transform:uppercase;letter-spacing:.05em}
        .section-title{padding:8px 16px 4px;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.05em;color:var(--secondary-text-color);border-top:1px solid var(--divider-color)}
        .rings-row{display:flex;align-items:center;gap:8px;padding:8px 16px 12px}
        .ring-wrap{display:flex;flex-direction:column;align-items:center;gap:2px}
        .ring-label{font-size:11px;color:var(--secondary-text-color)}
        .recovery-block{display:flex;flex-direction:column;align-items:center;gap:4px;margin-left:8px}
        .recovery-val{font-size:20px;font-weight:700;color:var(--primary-text-color)}
        .recovery-label{font-size:11px;color:var(--secondary-text-color)}
        .level-badge{font-size:11px;padding:2px 8px;border-radius:10px;background:var(--primary-color);color:var(--text-primary-color)}
        .stats{display:grid;grid-template-columns:repeat(3,1fr);border-top:1px solid var(--divider-color)}
        .stat{display:flex;flex-direction:column;align-items:center;padding:12px 8px;border-right:1px solid var(--divider-color);border-bottom:1px solid var(--divider-color)}
        .stat:last-child{border-right:none}
        .stat ha-icon{color:var(--primary-color);--mdc-icon-size:20px;margin-bottom:4px}
        .value{font-size:13px;font-weight:600;color:var(--primary-text-color)}
        .label{font-size:11px;color:var(--secondary-text-color);margin-top:2px}
        .status-row{padding:8px 16px 12px}
        .status-badge{display:inline-flex;align-items:center;background:color-mix(in srgb,var(--s-color) 15%,transparent);border:2px solid var(--s-color);border-radius:10px;padding:6px 20px}
        .status-val{font-size:16px;font-weight:700;color:var(--s-color)}
      </style>`;
  }

  getCardSize() { return 6; }
  static getConfigElement() { return document.createElement('garmin-training-card-editor'); }
  static getStubConfig() { return {entity:'sensor.garmin_connect_training_readiness',title:''}; }
}

if (!customElements.get('garmin-training-card-editor')) customElements.define('garmin-training-card-editor',GarminTrainingCardEditor);
if (!customElements.get('garmin-training-card')) {
  customElements.define('garmin-training-card',GarminTrainingCard);
  window.customCards=window.customCards||[];
  window.customCards.push({type:'garmin-training-card',name:'Garmin Training Card',description:'Training readiness, VO2max, training status and scores',
    getEntitySuggestion:(hass,entityId)=>garminEntitySuggestion(hass,entityId,'garmin-training-card','training_readiness','training_readiness')});
  console.info('%c GARMIN-TRAINING-CARD %c v'+VERSION+' ','background:#2d5bff;color:white;','');
}
const BODY_ENTITY_SUFFIXES = {
  body_battery:        'body_battery',
  body_battery_high:   'body_battery_highest',
  body_battery_low:    'body_battery_lowest',
  body_battery_charged:'body_battery_charged',
  body_battery_drained:'body_battery_drained',
  weight:              'weight',
  bmi:                 'bmi',
  body_fat:            'body_fat',
  body_water:          'body_water',
  muscle_mass:         'muscle_mass',
  bone_mass:           'bone_mass',
  fitness_age:         'fitness_age',
  achievable_age:      'achievable_fitness_age',
  chronological_age:   'chronological_age',
  metabolic_age:       'metabolic_age',
};

function bodyEntityPrefix(entityId) {
  if (!entityId) return null;
  for (const suffix of Object.values(BODY_ENTITY_SUFFIXES)) {
    const m = entityId.match(new RegExp(`^(sensor\\.(?:\\w+_)?garmin_connect(?:_\\w+)?)_${suffix}$`));
    if (m) return m[1];
  }
  const m = entityId.match(/^(sensor\.(?:\w+_)?garmin_connect(?:_\w+)?)_/);
  return m ? m[1] : null;
}

function be(prefix, key) { return `${prefix}_${BODY_ENTITY_SUFFIXES[key] ?? key}`; }





class GarminBodyCardEditor extends HTMLElement {
  constructor() { super(); this.attachShadow({mode:'open'}); this._config={}; this._hass=null; }
  set hass(hass) { this._hass=hass; const s=this.shadowRoot.getElementById('entity'); if(s)s.hass=hass; }
  setConfig(config) { this._config={...config}; this._render(); }

  _render() {
    const c=this._config, v=(k,d)=>c[k]!==undefined?c[k]:d;
    const toggle=(id,label)=>`<div class="toggle-row"><span class="toggle-label">${label}</span><ha-switch id="${id}" ${v(id,true)?'checked':''}></ha-switch></div>`;
    this.shadowRoot.innerHTML = editorStyles() + `
      <div class="editor">
        <div><label>${t(this._hass,'entity_label')}</label><ha-selector id="entity"></ha-selector></div>
        <div class="field"><label>${t(this._hass,'title_label')}</label><input id="title" type="text" placeholder="${esc(t(this._hass,'title_body'))}" value="${esc(v('title',''))}" /></div>
        <div class="field"><label>${t(this._hass,'history_days_label')}</label><input id="history_days" type="number" value="${esc(v('history_days',14))}" min="7" max="90" /></div>
        <div class="section-header">${t(this._hass,'sections')}</div>
        ${toggle('show_body_battery', t(this._hass,'show_body_battery'))}
        ${toggle('show_composition',  t(this._hass,'show_composition'))}
        ${toggle('show_fitness_age',  t(this._hass,'show_fitness_age'))}
      </div>`;

    const sel=this.shadowRoot.getElementById('entity');
    sel.hass=this._hass; sel.selector={entity:{integration:'garmin_connect',domain:'sensor'}}; sel.value=c.entity||''; sel.label='Entiteit';
    sel.addEventListener('value-changed',e=>{this._config={...this._config,entity:e.detail.value};this._fireChange();});
    this.shadowRoot.getElementById('title').addEventListener('input',e=>{this._config={...this._config,title:e.target.value};this._fireChange();});
    this.shadowRoot.getElementById('history_days').addEventListener('input',e=>{this._config={...this._config,history_days:parseInt(e.target.value)};this._fireChange();});
    for (const id of ['show_body_battery','show_composition','show_fitness_age']) {
      this.shadowRoot.getElementById(id).addEventListener('change',e=>{this._config={...this._config,[id]:e.target.checked};this._fireChange();});
    }
  }
  _fireChange() { this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:this._config}})); }
}

class GarminBodyCard extends HTMLElement {
  constructor() { super(); this.attachShadow({mode:'open'}); this._hass=null; this._config=null; this._lastKey=null; this._historyLoaded=false; this._historyPoints=[]; }

  setConfig(config) {
    if (!config.entity) throw new Error('entity is required');
    this._config={title:'',history_days:14,show_body_battery:true,show_composition:true,show_fitness_age:true,...config};
  }

  set hass(hass) {
    this._hass=hass; if(!this._config)return;
    const prefix=bodyEntityPrefix(this._config.entity);
    const key=Object.keys(BODY_ENTITY_SUFFIXES).map(k=>hass.states[be(prefix,k)]?.last_changed).join('|');
    if (key===this._lastKey) return;
    this._lastKey=key;
    this._render(prefix);
    const histEnt=be(prefix,'body_battery');
    if (this._config.show_body_battery!==false&&(!this._historyLoaded||this._lastHistEnt!==histEnt)) {
      this._lastHistEnt=histEnt; this._historyLoaded=false; this._loadHistory(histEnt,prefix);
    }
  }

  connectedCallback() {
    if (this._hass&&this._config) {
      this._lastKey=null; this._historyLoaded=false;
      const prefix=bodyEntityPrefix(this._config.entity);
      this._render(prefix);
      if (this._config.show_body_battery!==false) this._loadHistory(be(prefix,'body_battery'),prefix);
    }
  }

  async _loadHistory(entityId, prefix) {
    if (!this._hass?.connection) return;
    this._historyPoints = await loadHistory(this._hass, entityId, this._config.history_days||30);
    this._historyLoaded = true;
    this._render(prefix);
  }


  _render(prefix) {
    const hass=this._hass, cfg=this._config;
    const bb       = stateNum(hass, be(prefix,'body_battery'));
    const bbHigh   = stateNum(hass, be(prefix,'body_battery_high'));
    const bbLow    = stateNum(hass, be(prefix,'body_battery_low'));
    const bbCharged= stateNum(hass, be(prefix,'body_battery_charged'));
    const bbDrained= stateNum(hass, be(prefix,'body_battery_drained'));
    const weight   = stateNum(hass, be(prefix,'weight'));
    const bmi      = stateNum(hass, be(prefix,'bmi'));
    const fat      = stateNum(hass, be(prefix,'body_fat'));
    const water    = stateNum(hass, be(prefix,'body_water'));
    const muscle   = stateNum(hass, be(prefix,'muscle_mass'));
    const bone     = stateNum(hass, be(prefix,'bone_mass'));
    const fitAge   = stateNum(hass, be(prefix,'fitness_age'));
    const achAge   = stateNum(hass, be(prefix,'achievable_age'));
    const chronAge = stateNum(hass, be(prefix,'chronological_age'));
    const metaAge  = stateNum(hass, be(prefix,'metabolic_age'));

    const bbColor = batteryColor(bb);

    const bbSection = cfg.show_body_battery !== false ? `
      <div class="section-title">${t(hass,'body_battery')}</div>
      <div class="bb-top">
        <div class="bb-current">
          <ha-icon icon="${batteryIcon(bb)}" style="color:${bbColor};--mdc-icon-size:36px"></ha-icon>
          <span class="bb-val" style="color:${bbColor}">${bb != null ? Math.round(bb) : '—'}%</span>
        </div>
        <div class="bb-stats">
          ${bbHigh   != null ? `<div class="bb-stat"><span class="bb-stat-val">${Math.round(bbHigh)}%</span><span class="bb-stat-label">${t(hass,'body_battery_highest')}</span></div>` : ''}
          ${bbLow    != null ? `<div class="bb-stat"><span class="bb-stat-val">${Math.round(bbLow)}%</span><span class="bb-stat-label">${t(hass,'body_battery_lowest')}</span></div>` : ''}
          ${bbCharged!= null ? `<div class="bb-stat"><span class="bb-stat-val" style="color:#6bcb77">+${Math.round(bbCharged)}%</span><span class="bb-stat-label">${t(hass,'charged')}</span></div>` : ''}
          ${bbDrained!= null ? `<div class="bb-stat"><span class="bb-stat-val" style="color:#f4845f">-${Math.round(bbDrained)}%</span><span class="bb-stat-label">${t(hass,'drained')}</span></div>` : ''}
        </div>
      </div>
      <div class="chart-wrap">${buildLineChart(this._historyPoints,bbColor,{minY:0,maxY:100,H:80},`<div class="no-history">${t(hass,'no_history')}</div>`)}</div>` : '';

    const compItems = [
      weight  != null ? {icon:'mdi:scale',      label:t(hass,'weight'),    value:weight.toFixed(1)+' kg'} : null,
      bmi     != null ? {icon:'mdi:human',       label:t(hass,'bmi'),        value:bmi.toFixed(1)} : null,
      fat     != null ? {icon:'mdi:water',       label:t(hass,'body_fat'), value:fat.toFixed(1)+'%'} : null,
      water   != null ? {icon:'mdi:water-outline',label:t(hass,'body_water'),value:water.toFixed(1)+'%'} : null,
      muscle  != null ? {icon:'mdi:arm-flex',    label:t(hass,'muscle_mass'), value:muscle.toFixed(1)+' kg'} : null,
      bone    != null ? {icon:'mdi:bone',        label:t(hass,'bone_mass'),   value:bone.toFixed(1)+' kg'} : null,
    ].filter(Boolean);

    const compSection = cfg.show_composition !== false && compItems.length ? `
      <div class="section-title">${t(hass,'composition')}</div>
      <div class="stats" style="grid-template-columns:repeat(${Math.min(compItems.length,3)},1fr)">
        ${compItems.map(s=>`<div class="stat"><ha-icon icon="${s.icon}"></ha-icon><span class="value">${s.value}</span><span class="label">${s.label}</span></div>`).join('')}
      </div>` : '';

    const ageSection = cfg.show_fitness_age !== false && fitAge != null ? `
      <div class="section-title">${t(hass,'fitness_age')}</div>
      <div class="age-row">
        <div class="age-item">
          <span class="age-val" style="color:${fitAge <= (chronAge??99) ? '#6bcb77' : '#f4845f'}">${fitAge.toFixed(1)}</span>
          <span class="age-label">${t(hass,'fitness_age')}</span>
        </div>
        ${achAge   != null ? `<div class="age-item"><span class="age-val" style="color:#6bcb77">${achAge.toFixed(1)}</span><span class="age-label">${t(hass,'achievable')}</span></div>` : ''}
        ${chronAge != null ? `<div class="age-item"><span class="age-val">${Math.round(chronAge)}</span><span class="age-label">${t(hass,'calendar_age')}</span></div>` : ''}
        ${metaAge  != null ? `<div class="age-item"><span class="age-val">${Math.round(metaAge)}</span><span class="age-label">${t(hass,'metabolic_age')}</span></div>` : ''}
      </div>` : '';

    this.shadowRoot.innerHTML = `
      <ha-card>
        <div class="card-header"><ha-icon icon="mdi:human"></ha-icon><span>${esc(cfg.title||t(hass,'title_body'))}</span></div>
        ${bbSection}${compSection}${ageSection}
      </ha-card>
      <style>
        ha-card{overflow:hidden}
        .card-header{display:flex;align-items:center;gap:8px;padding:12px 16px 0;font-size:14px;font-weight:500;color:var(--secondary-text-color);text-transform:uppercase;letter-spacing:.05em}
        .section-title{padding:8px 16px 4px;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.05em;color:var(--secondary-text-color);border-top:1px solid var(--divider-color)}
        .bb-top{display:flex;align-items:center;gap:16px;padding:8px 16px 4px}
        .bb-current{display:flex;align-items:center;gap:6px}
        .bb-val{font-size:28px;font-weight:700}
        .bb-stats{display:flex;gap:12px;flex-wrap:wrap}
        .bb-stat{display:flex;flex-direction:column;align-items:center}
        .bb-stat-val{font-size:14px;font-weight:600;color:var(--primary-text-color)}
        .bb-stat-label{font-size:10px;color:var(--secondary-text-color)}
        .chart-wrap{padding:4px 12px 8px}
        .no-history{padding:12px;text-align:center;color:var(--secondary-text-color);font-size:13px}
        .stats{display:grid;border-top:1px solid var(--divider-color)}
        .stat{display:flex;flex-direction:column;align-items:center;padding:12px 8px;border-right:1px solid var(--divider-color);border-bottom:1px solid var(--divider-color)}
        .stat:last-child{border-right:none}
        .stat ha-icon{color:var(--primary-color);--mdc-icon-size:20px;margin-bottom:4px}
        .value{font-size:13px;font-weight:600;color:var(--primary-text-color)}
        .label{font-size:11px;color:var(--secondary-text-color);margin-top:2px}
        .age-row{display:flex;justify-content:space-around;padding:8px 16px 12px}
        .age-item{display:flex;flex-direction:column;align-items:center;gap:2px}
        .age-val{font-size:22px;font-weight:700;color:var(--primary-text-color)}
        .age-label{font-size:11px;color:var(--secondary-text-color)}
      </style>`;
  }

  getCardSize() { return 6; }
  static getConfigElement() { return document.createElement('garmin-body-card-editor'); }
  static getStubConfig() { return {entity:'sensor.garmin_connect_body_battery',title:''}; }
}

if (!customElements.get('garmin-body-card-editor')) customElements.define('garmin-body-card-editor',GarminBodyCardEditor);
if (!customElements.get('garmin-body-card')) {
  customElements.define('garmin-body-card',GarminBodyCard);
  window.customCards=window.customCards||[];
  window.customCards.push({type:'garmin-body-card',name:'Garmin Body Card',description:'Body battery history, body composition and fitness age',
    getEntitySuggestion:(hass,entityId)=>garminEntitySuggestion(hass,entityId,'garmin-body-card','body_battery','body_battery')});
  console.info('%c GARMIN-BODY-CARD %c v'+VERSION+' ','background:#6bcb77;color:white;','');
}
const SUMMARY_ENTITY_SUFFIXES = {
  steps:              'steps',
  step_goal:          'daily_step_goal',
  yesterday_steps:    'yesterday_steps',
  intensity:          'intensity_minutes',
  intensity_goal:     'intensity_minutes_goal',
  moderate:           'moderate_intensity_minutes',
  vigorous:           'vigorous_intensity_minutes',
  active_calories:    'active_calories',
  total_calories:     'calories',
  bmr_calories:       'bmr_calories',
  active_time:        'active_time',
  sedentary_time:     'sedentary_time',
  distance:           'distance',
};

function summaryEntityPrefix(entityId) {
  if (!entityId) return null;
  for (const suffix of Object.values(SUMMARY_ENTITY_SUFFIXES)) {
    const m = entityId.match(new RegExp(`^(sensor\\.(?:\\w+_)?garmin_connect(?:_\\w+)?)_${suffix}$`));
    if (m) return m[1];
  }
  const m = entityId.match(/^(sensor\.(?:\w+_)?garmin_connect(?:_\w+)?)_/);
  return m ? m[1] : null;
}

function se(prefix, key) { return `${prefix}_${SUMMARY_ENTITY_SUFFIXES[key] ?? key}`; }



class GarminActivitySummaryCardEditor extends HTMLElement {
  constructor() { super(); this.attachShadow({mode:'open'}); this._config={}; this._hass=null; }
  set hass(hass) { this._hass=hass; const s=this.shadowRoot.getElementById('entity'); if(s)s.hass=hass; }
  setConfig(config) { this._config={...config}; this._render(); }

  _render() {
    const c=this._config, v=(k,d)=>c[k]!==undefined?c[k]:d;
    const toggle=(id,label)=>`<div class="toggle-row"><span class="toggle-label">${label}</span><ha-switch id="${id}" ${v(id,true)?'checked':''}></ha-switch></div>`;
    this.shadowRoot.innerHTML = editorStyles() + `
      <div class="editor">
        <div><label>${t(this._hass,'entity_label')}</label><ha-selector id="entity"></ha-selector></div>
        <div class="field"><label>${t(this._hass,'title_label')}</label><input id="title" type="text" placeholder="${esc(t(this._hass,'title_summary'))}" value="${esc(v('title',''))}" /></div>
        <div class="section-header">${t(this._hass,'sections')}</div>
        ${toggle('show_steps',     t(this._hass,'show_steps'))}
        ${toggle('show_intensity', t(this._hass,'show_intensity'))}
        ${toggle('show_calories',  t(this._hass,'show_calories'))}
      </div>`;

    const sel=this.shadowRoot.getElementById('entity');
    sel.hass=this._hass; sel.selector={entity:{integration:'garmin_connect',domain:'sensor'}}; sel.value=c.entity||''; sel.label='Entiteit';
    sel.addEventListener('value-changed',e=>{this._config={...this._config,entity:e.detail.value};this._fireChange();});
    this.shadowRoot.getElementById('title').addEventListener('input',e=>{this._config={...this._config,title:e.target.value};this._fireChange();});
    for (const id of ['show_steps','show_intensity','show_calories']) {
      this.shadowRoot.getElementById(id).addEventListener('change',e=>{this._config={...this._config,[id]:e.target.checked};this._fireChange();});
    }
  }
  _fireChange() { this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:this._config}})); }
}

class GarminActivitySummaryCard extends HTMLElement {
  constructor() { super(); this.attachShadow({mode:'open'}); this._hass=null; this._config=null; this._lastKey=null; }

  setConfig(config) {
    if (!config.entity) throw new Error('entity is required');
    this._config={title:'',show_steps:true,show_intensity:true,show_calories:true,...config};
  }

  set hass(hass) {
    this._hass=hass; if(!this._config)return;
    const prefix=summaryEntityPrefix(this._config.entity);
    const key=Object.keys(SUMMARY_ENTITY_SUFFIXES).map(k=>hass.states[se(prefix,k)]?.last_changed).join('|');
    if (key===this._lastKey) return;
    this._lastKey=key; this._render(prefix);
  }

  connectedCallback() { if(this._hass&&this._config){this._lastKey=null;this._render(summaryEntityPrefix(this._config.entity));} }

  _render(prefix) {
    const hass=this._hass, cfg=this._config;
    const steps         = stateNum(hass, se(prefix,'steps'));
    const stepGoal      = stateNum(hass, se(prefix,'step_goal'));
    const yesterdaySteps= stateNum(hass, se(prefix,'yesterday_steps'));
    const intensity     = stateNum(hass, se(prefix,'intensity'));
    const intensityGoal = stateNum(hass, se(prefix,'intensity_goal'));
    const moderate      = attrVal(hass,  se(prefix,'intensity'), 'moderate_minutes') ?? stateNum(hass, se(prefix,'moderate'));
    const vigorous      = attrVal(hass,  se(prefix,'intensity'), 'vigorous_minutes') ?? stateNum(hass, se(prefix,'vigorous'));
    const activeCal     = stateNum(hass, se(prefix,'active_calories'));
    const totalCal      = stateNum(hass, se(prefix,'total_calories'));
    const bmrCal        = stateNum(hass, se(prefix,'bmr_calories'));
    const activeTime    = stateNum(hass, se(prefix,'active_time'));
    const sedentaryTime = stateNum(hass, se(prefix,'sedentary_time'));
    const distance      = stateNum(hass, se(prefix,'distance'));

    const stepColor = steps != null && stepGoal != null && steps >= stepGoal ? '#6bcb77' : 'var(--primary-color)';

    const stepsSection = cfg.show_steps !== false ? `
      <div class="section-title">${t(hass,'steps')}</div>
      <div class="steps-row">
        <div class="steps-main">
          <ha-icon icon="mdi:walk" style="color:${stepColor};--mdc-icon-size:28px"></ha-icon>
          <div class="steps-nums">
            <span class="steps-val" style="color:${stepColor}">${steps != null ? steps.toLocaleString() : '—'}</span>
            ${stepGoal != null ? `<span class="steps-goal">/ ${stepGoal.toLocaleString()}</span>` : ''}
          </div>
        </div>
        ${distance != null ? `<div class="steps-dist"><ha-icon icon="mdi:map-marker-distance"></ha-icon><span>${fmtDistance(distance)}</span></div>` : ''}
        ${yesterdaySteps != null ? `<div class="steps-dist"><ha-icon icon="mdi:calendar-today"></ha-icon><span>${yesterdaySteps.toLocaleString()} ${t(hass,'yesterday')}</span></div>` : ''}
      </div>
      ${progressBar(hass,steps, stepGoal, stepColor)}` : '';

    const intensityColor = intensity != null && intensityGoal != null && intensity >= intensityGoal ? '#6bcb77' : 'var(--primary-color)';
    const intensitySection = cfg.show_intensity !== false ? `
      <div class="section-title">${t(hass,'intensity_minutes')}</div>
      <div class="intensity-row">
        <div class="intensity-item">
          <ha-icon icon="mdi:lightning-bolt" style="color:${intensityColor}"></ha-icon>
          <span class="intensity-val" style="color:${intensityColor}">${fmtNum(intensity)}${intensityGoal != null ? ' <span class="intensity-goal">/ '+Math.round(intensityGoal)+'</span>' : ''}</span>
          <span class="intensity-label">${t(hass,'total')}</span>
        </div>
        ${moderate != null ? `<div class="intensity-item"><ha-icon icon="mdi:walk"></ha-icon><span class="intensity-val">${fmtNum(moderate)}</span><span class="intensity-label">${t(hass,'moderate')}</span></div>` : ''}
        ${vigorous != null ? `<div class="intensity-item"><ha-icon icon="mdi:run-fast"></ha-icon><span class="intensity-val">${fmtNum(vigorous)}</span><span class="intensity-label">${t(hass,'vigorous')}</span></div>` : ''}
      </div>
      ${progressBar(hass,intensity, intensityGoal, intensityColor)}` : '';

    const calItems = [
      activeCal  != null ? {icon:'mdi:fire',          label:t(hass,'active_calories'), value:Math.round(activeCal)+' kcal'} : null,
      bmrCal     != null ? {icon:'mdi:heart-pulse',   label:t(hass,'bmr'),             value:Math.round(bmrCal)+' kcal'} : null,
      totalCal   != null ? {icon:'mdi:sigma',         label:t(hass,'total_calories'),  value:Math.round(totalCal)+' kcal'} : null,
      activeTime != null ? {icon:'mdi:timer-outline', label:t(hass,'active_time'),     value:fmtMinutes(activeTime, hass)} : null,
      sedentaryTime!=null? {icon:'mdi:seat',          label:t(hass,'sedentary_time'),  value:fmtMinutes(sedentaryTime, hass)} : null,
    ].filter(Boolean);

    const calSection = cfg.show_calories !== false && calItems.length ? `
      <div class="section-title">${t(hass,'show_calories')}</div>
      <div class="stats" style="grid-template-columns:repeat(${Math.min(calItems.length,3)},1fr)">
        ${calItems.map(s=>`<div class="stat"><ha-icon icon="${s.icon}"></ha-icon><span class="value">${s.value}</span><span class="label">${s.label}</span></div>`).join('')}
      </div>` : '';

    this.shadowRoot.innerHTML = `
      <ha-card>
        <div class="card-header"><ha-icon icon="mdi:shoe-sneaker"></ha-icon><span>${esc(cfg.title||t(hass,'title_summary'))}</span></div>
        ${stepsSection}${intensitySection}${calSection}
      </ha-card>
      <style>
        ha-card{overflow:hidden}
        .card-header{display:flex;align-items:center;gap:8px;padding:12px 16px 0;font-size:14px;font-weight:500;color:var(--secondary-text-color);text-transform:uppercase;letter-spacing:.05em}
        .section-title{padding:8px 16px 4px;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.05em;color:var(--secondary-text-color);border-top:1px solid var(--divider-color)}
        .steps-row{display:flex;align-items:center;gap:16px;padding:8px 16px 4px;flex-wrap:wrap}
        .steps-main{display:flex;align-items:center;gap:8px}
        .steps-nums{display:flex;align-items:baseline;gap:4px}
        .steps-val{font-size:28px;font-weight:700}
        .steps-goal{font-size:14px;color:var(--secondary-text-color)}
        .steps-dist{display:flex;align-items:center;gap:4px;font-size:13px;color:var(--secondary-text-color)}
        .steps-dist ha-icon{--mdc-icon-size:16px}
        .progress-wrap{padding:4px 16px 10px;display:flex;align-items:center;gap:8px}
        .progress-track{flex:1;height:6px;border-radius:3px;background:var(--divider-color);overflow:hidden}
        .progress-fill{height:100%;border-radius:3px;transition:width .3s}
        .progress-label{font-size:11px;color:var(--secondary-text-color);white-space:nowrap}
        .intensity-row{display:flex;align-items:center;gap:0;padding:8px 16px 4px}
        .intensity-item{display:flex;align-items:center;gap:6px;padding:0 16px 0 0}
        .intensity-item ha-icon{color:var(--primary-color);--mdc-icon-size:18px;flex-shrink:0}
        .intensity-val{font-size:15px;font-weight:600;color:var(--primary-text-color)}
        .intensity-goal{font-size:12px;font-weight:400;color:var(--secondary-text-color)}
        .intensity-label{font-size:11px;color:var(--secondary-text-color);margin-left:2px}
        .stats{display:grid;border-top:1px solid var(--divider-color)}
        .stat{display:flex;flex-direction:column;align-items:center;padding:12px 8px;border-right:1px solid var(--divider-color);border-bottom:1px solid var(--divider-color)}
        .stat:last-child{border-right:none}
        .stat ha-icon{color:var(--primary-color);--mdc-icon-size:20px;margin-bottom:4px}
        .value{font-size:13px;font-weight:600;color:var(--primary-text-color)}
        .label{font-size:11px;color:var(--secondary-text-color);margin-top:2px}
      </style>`;
  }

  getCardSize() { return 5; }
  static getConfigElement() { return document.createElement('garmin-activity-summary-card-editor'); }
  static getStubConfig() { return {entity:'sensor.garmin_connect_steps',title:''}; }
}

if (!customElements.get('garmin-activity-summary-card-editor')) customElements.define('garmin-activity-summary-card-editor',GarminActivitySummaryCardEditor);
if (!customElements.get('garmin-activity-summary-card')) {
  customElements.define('garmin-activity-summary-card',GarminActivitySummaryCard);
  window.customCards=window.customCards||[];
  window.customCards.push({type:'garmin-activity-summary-card',name:'Garmin Activity Summary Card',description:'Steps, intensity minutes and calories',
    getEntitySuggestion:(hass,entityId)=>garminEntitySuggestion(hass,entityId,'garmin-activity-summary-card','steps','steps')});
  console.info('%c GARMIN-ACTIVITY-SUMMARY-CARD %c v'+VERSION+' ','background:#ffd166;color:#333;','');
}

const SENSOR_TYPE_ICON = {
  HEART_RATE: 'mdi:heart-pulse',
  BIKE_SPEED: 'mdi:speedometer',
  BIKE_POWER: 'mdi:lightning-bolt',
  BIKE_RADAR: 'mdi:radar',
  SHIFTING: 'mdi:cog-transfer',
  ANTFS: 'mdi:antenna',
  BIKE_CADENCE: 'mdi:rotate-right',
  RUNNING_DYNAMICS: 'mdi:run',
};

const BATTERY_STATUS_COLOR = {
  CRITICAL: 'var(--error-color,#e05c6a)',
  LOW: 'var(--warning-color,#e0956a)',
  GOOD: 'var(--success-color,#43a047)',
  OK: 'var(--success-color,#43a047)',
  NEW: '#3a5fc8',
  UNKNOWN: 'var(--secondary-text-color)',
};

const BATTERY_STATUS_ICON = {
  CRITICAL: 'mdi:battery-alert',
  LOW: 'mdi:battery-low',
  GOOD: 'mdi:battery-medium',
  OK: 'mdi:battery-high',
  NEW: 'mdi:battery',
  UNKNOWN: 'mdi:battery-unknown',
};

class GarminSensorsCardEditor extends HTMLElement {
  constructor(){super();this.attachShadow({mode:'open'});this._config={};this._hass=null;}
  set hass(hass){this._hass=hass;const s=this.shadowRoot.getElementById('entity');if(s)s.hass=hass;}
  setConfig(config){this._config={...config};this._render();}

  _render() {
    const c=this._config;
    this.shadowRoot.innerHTML = editorStyles() + `
      <div class="editor">
        <div><label>${t(this._hass,'sensors_entity_label')}</label><ha-selector id="entity"></ha-selector></div>
        <div class="field"><label>${t(this._hass,'title_label')}</label><input id="title" type="text" value="${esc(c.title||t(this._hass,'sensors_title'))}" /></div>
        <div class="toggle-row"><span class="toggle-label">${t(this._hass,'sensors_only_low')}</span><ha-switch id="only_low" ${c.only_low?'checked':''}></ha-switch></div>
      </div>`;
    const sel=this.shadowRoot.getElementById('entity');
    sel.hass=this._hass; sel.selector={entity:{integration:'garmin_connect',domain:'sensor'}}; sel.value=c.entity||''; sel.label='Entiteit';
    sel.addEventListener('value-changed',e=>{this._config={...this._config,entity:e.detail.value};this._fireChange();});
    this.shadowRoot.getElementById('title').addEventListener('input',e=>{this._config={...this._config,title:e.target.value};this._fireChange();});
    this.shadowRoot.getElementById('only_low').addEventListener('change',e=>{this._config={...this._config,only_low:e.target.checked};this._fireChange();});
  }

  _fireChange(){this.dispatchEvent(new CustomEvent('config-changed',{detail:{config:this._config}}));}
}

class GarminSensorsCard extends HTMLElement {
  constructor(){super();this.attachShadow({mode:'open'});this._hass=null;this._config=null;this._lastChanged=null;}

  setConfig(config){
    if(!config.entity)throw new Error('entity is required');
    this._config={title:'',...config};
  }

  set hass(hass){
    this._hass=hass;
    if(!this._config)return;
    const changed=hass.states[this._config.entity]?.last_changed;
    if(changed===this._lastChanged)return;
    this._lastChanged=changed;
    this._render();
  }

  connectedCallback(){if(this._hass&&this._config){this._lastChanged=null;this._render();}}

  _render(){
    const hass=this._hass, cfg=this._config;
    const title=cfg.title||t(hass,'sensors_title');
    const state=hass.states[cfg.entity];
    const sensors=(state?.attributes?.sensors||[]).filter(s=>s.deviceName);
    const lowStatuses=['CRITICAL','LOW'];
    const filteredSensors=cfg.only_low
      ? sensors.filter(s=>lowStatuses.includes(s.batteryStatus))
      : sensors;

    // group by deviceName
    const groups={};
    for(const s of filteredSensors){
      const key=s.deviceName||'Onbekend';
      if(!groups[key])groups[key]=[];
      groups[key].push(s);
    }

    const rows=Object.entries(groups).map(([name,items])=>{
      const sensorRows=items.map(s=>{
        const icon=SENSOR_TYPE_ICON[s.sensorType]||'mdi:bluetooth';
        const batColor=BATTERY_STATUS_COLOR[s.batteryStatus]||BATTERY_STATUS_COLOR.UNKNOWN;
        const batIcon=BATTERY_STATUS_ICON[s.batteryStatus]||'mdi:battery-unknown';
        const batLabel=s.batteryLevel!=null?`${s.batteryLevel}%`:s.batteryStatus||'—';
        const lastConn=s.lastConnected?new Date(s.lastConnected).toLocaleString(undefined,{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'—';
        const typeLabel=(s.sensorType||'').replace(/_/g,' ').toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());
        return `
          <div class="sensor-row">
            <ha-icon icon="${icon}" class="type-icon"></ha-icon>
            <div class="sensor-info">
              <span class="sensor-type">${esc(typeLabel)}</span>
              <span class="sensor-last">${t(hass,'sensors_last_conn')}: ${esc(lastConn)}</span>
            </div>
            <div class="battery" style="color:${batColor}">
              <ha-icon icon="${batIcon}" style="--mdc-icon-size:16px;"></ha-icon>
              <span>${esc(batLabel)}</span>
            </div>
          </div>`;
      }).join('');

      return `
        <div class="group">
          <div class="group-header">${esc(name)}</div>
          ${sensorRows}
        </div>`;
    }).join('');

    this.shadowRoot.innerHTML = `
      <ha-card>
        <div class="card-header"><ha-icon icon="mdi:bluetooth-connect"></ha-icon><span>${esc(title)}</span><span class="count">${filteredSensors.length}${cfg.only_low?'/'+sensors.length:''}</span></div>
        <div class="content">${rows||`<div class="empty">${t(hass,'sensors_none')}</div>`}</div>
      </ha-card>
      <style>
        ha-card{overflow:hidden}
        .card-header{display:flex;align-items:center;gap:8px;padding:12px 16px;font-size:14px;font-weight:500;color:var(--secondary-text-color);text-transform:uppercase;letter-spacing:.05em;border-bottom:1px solid var(--divider-color)}
        .count{margin-left:auto;background:var(--primary-color);color:white;border-radius:10px;padding:1px 8px;font-size:12px;font-weight:700}
        .group{border-bottom:1px solid var(--divider-color)}
        .group:last-child{border-bottom:none}
        .group-header{padding:8px 16px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--primary-color);background:color-mix(in srgb,var(--primary-color) 8%,transparent)}
        .sensor-row{display:flex;align-items:center;gap:10px;padding:8px 16px;border-top:1px solid var(--divider-color)}
        .sensor-row:first-of-type{border-top:none}
        .type-icon{--mdc-icon-size:20px;color:var(--secondary-text-color);flex-shrink:0}
        .sensor-info{flex:1;min-width:0}
        .sensor-type{display:block;font-size:13px;font-weight:500;color:var(--primary-text-color)}
        .sensor-last{display:block;font-size:11px;color:var(--secondary-text-color)}
        .battery{display:flex;align-items:center;gap:3px;font-size:12px;font-weight:600;flex-shrink:0}
        .empty{padding:16px;text-align:center;color:var(--secondary-text-color);font-size:13px}
      </style>`;
  }

  getCardSize(){return 5;}
  static getConfigElement(){return document.createElement('garmin-sensors-card-editor');}
  static getStubConfig(){return{entity:'sensor.garmin_connect_connected_sensors',title:''};}
}

if(!customElements.get('garmin-sensors-card-editor'))customElements.define('garmin-sensors-card-editor',GarminSensorsCardEditor);
if(!customElements.get('garmin-sensors-card')){
  customElements.define('garmin-sensors-card',GarminSensorsCard);
  window.customCards=window.customCards||[];
  window.customCards.push({type:'garmin-sensors-card',name:'Garmin Sensors Card',description:'Connected Garmin sensors with battery status',
    getEntitySuggestion:(hass,entityId)=>garminEntitySuggestion(hass,entityId,'garmin-sensors-card','sensors_title','connected_sensors')});
  console.info('%c GARMIN-SENSORS-CARD %c v'+VERSION+' ','background:#3a5fc8;color:white;','');
}
