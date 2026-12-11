const form = document.querySelector('#carForm');
const fields = ['name','purchase','resale','years','km','energy','consumption','unitPrice','rca','tax','service','tires','parking','other'];
const moneyFields = ['purchase','resale','unitPrice','rca','tax','service','tires','parking','other'];
const compareDefaults = {name:'Mașina B',purchase:98000,resale:56000,years:5,km:15000,energy:'kwh',consumption:17,unitPrice:1.35,rca:2100,tax:500,service:1400,tires:900,parking:120,other:600};
const currencyNames = {RON:'Lei românești',EUR:'Euro',GBP:'Lire sterline',USD:'Dolari americani'};
const labels = {depreciation:'Depreciere',energy:'Energie',rca:'RCA',tax:'Taxe + rovinietă',service:'Service',tires:'Anvelope',parking:'Parcare',other:'Altele'};
const ratesKey = 'bpr-fx-rates-v1';
const ratesPerRON = {RON:1};
let rateDate = '';
let currentCurrency = 'RON';
let compareForm = null;

const integer = new Intl.NumberFormat('ro-RO',{maximumFractionDigits:0});
const precise = new Intl.NumberFormat('ro-RO',{minimumFractionDigits:2,maximumFractionDigits:2});

function readForm(source) {
  const data = {};
  for (const key of fields) {
    const control = source.elements[key];
    data[key] = control.type === 'number' ? Math.max(0,Number(control.value) || 0) : control.value;
  }
  data.years = Math.max(1,data.years || 1);
  data.km = Math.max(1,data.km || 1);
  data.name = data.name.trim() || 'Mașina mea';
  data.currency = currentCurrency;
  return data;
}

function fillForm(source,data) {
  for (const key of fields) {
    const control = source.elements[key];
    if (control) control.value = data[key] ?? '';
  }
}

function convertAmount(value,from,to) {
  const sourceRate = ratesPerRON[from];
  const targetRate = ratesPerRON[to];
  if (!sourceRate || !targetRate) return value;
  return value * targetRate / sourceRate;
}

function convertForm(source,from,to) {
  for (const key of moneyFields) {
    const control = source.elements[key];
    const value = Number(control.value);
    if (!Number.isFinite(value)) continue;
    control.value = String(Math.round(convertAmount(value,from,to)*100)/100);
  }
}

function asRON(value,currency=currentCurrency) {
  const rate = ratesPerRON[currency] || 1;
  return value / rate;
}

function formatCurrency(ronValue,currency=currentCurrency,digits=0) {
  const value = ronValue * (ratesPerRON[currency] || 1);
  return new Intl.NumberFormat('ro-RO',{style:'currency',currency,minimumFractionDigits:digits,maximumFractionDigits:digits}).format(value);
}

function calculate(data,currency=data.currency || currentCurrency) {
  const energy = asRON(data.km * data.consumption / 100 * data.unitPrice,currency);
  const depreciation = Math.max(0,asRON(data.purchase,currency)-asRON(data.resale,currency))/data.years;
  const rows = {
    depreciation,
    energy,
    rca:asRON(data.rca,currency),
    tax:asRON(data.tax,currency),
    service:asRON(data.service,currency),
    tires:asRON(data.tires,currency),
    parking:asRON(data.parking*12,currency),
    other:asRON(data.other,currency)
  };
  const annual = Object.values(rows).reduce((sum,value)=>sum+value,0);
  return {rows,annual,monthly:annual/12,perKm:annual/data.km,ownership:annual*data.years};
}

function toast(message) {
  const element = document.querySelector('#toast');
  element.textContent = message;
  element.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(()=>element.classList.remove('show'),2400);
}

function updateEnergyLabels(source) {
  const electric = source.elements.energy.value === 'kwh';
  source.querySelector('[data-label="consumption"]').textContent = electric ? 'Consum mediu electric' : 'Consum mediu';
  source.querySelector('[data-unit="consumption"]').textContent = electric ? 'kWh/100 km' : 'L/100 km';
  source.querySelector('[data-label="price"]').textContent = electric ? 'Preț energie' : 'Preț combustibil';
}

function updateCurrencyUnits(source) {
  updateEnergyLabels(source);
  for (const key of moneyFields) {
    const control = source.elements[key];
    if (!control) continue;
    const unit = control.closest('.field').querySelector('.input-wrap b');
    if (key === 'unitPrice') unit.textContent = `${currentCurrency}/${source.elements.energy.value === 'kwh' ? 'kWh' : 'L'}`;
    else if (key === 'purchase' || key === 'resale') unit.textContent = currentCurrency;
    else if (key === 'parking') unit.textContent = `${currentCurrency}/lună`;
    else unit.textContent = `${currentCurrency}/an`;
  }
}

function updateRateStatus() {
  const status = document.querySelector('#rateStatus');
  const select = document.querySelector('#currencySelect');
  for (const option of select.options) option.disabled = !ratesPerRON[option.value];
  select.value = currentCurrency;
  if (rateDate) {
    status.replaceChildren(document.createTextNode(`Curs de referință din ${rateDate} · `));
    const source = document.createElement('a');
    source.href = 'https://frankfurter.dev/';
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    source.textContent = 'Frankfurter / BCE';
    status.append(source);
  } else {
    status.textContent = 'Moneda de bază este RON. Pentru conversie, este necesară conexiunea la internet.';
  }
}

function render() {
  const data = readForm(form);
  const result = calculate(data);
  document.querySelector('#resultName').textContent = data.name;
  document.querySelector('#monthlyTotal').textContent = formatCurrency(result.monthly);
  document.querySelector('#annualTotal').textContent = formatCurrency(result.annual);
  document.querySelector('#perKm').textContent = `${formatCurrency(result.perKm,currentCurrency,2)}/km`;
  document.querySelector('#ownershipTotal').textContent = formatCurrency(result.ownership);
  const entries = Object.entries(result.rows).filter(([,value])=>value>0).sort((a,b)=>b[1]-a[1]);
  const max = Math.max(...entries.map(([,value])=>value),1);
  document.querySelector('#breakdown').innerHTML = entries.map(([key,value])=>`<div class="breakdown-row"><span>${labels[key]}</span><div class="breakdown-bar"><i style="width:${Math.max(1,value/max*100)}%"></i></div><span class="breakdown-value">${formatCurrency(value/12)}</span></div>`).join('') || '<p class="saved-empty">Adaugă o cheltuială pentru a vedea detaliile.</p>';
  document.querySelector('#biggestCost').textContent = entries[0] ? labels[entries[0][0]].toLowerCase() : 'costurile tale';
  if (compareForm && !document.querySelector('#comparePanel').hidden) renderComparison(data,result);
}

function renderComparison(base,baseResult) {
  const second = readForm(compareForm);
  const other = calculate(second);
  const difference = baseResult.monthly-other.monthly;
  const winner = difference === 0
    ? 'Ambele mașini au același cost lunar estimat.'
    : `${escapeHtml(difference>0?second.name:base.name)} este mai ieftină cu <strong>${formatCurrency(Math.abs(difference))} / lună</strong> (aprox. ${formatCurrency(Math.abs(difference)*12)} pe an).`;
  document.querySelector('#comparisonResult').innerHTML = `${winner}<br><span>Cost estimat: ${escapeHtml(base.name)} — <b>${formatCurrency(baseResult.monthly)}/lună</b> · ${escapeHtml(second.name)} — <b>${formatCurrency(other.monthly)}/lună</b>.</span>`;
}

function createCompareForm() {
  const clone = form.cloneNode(true);
  clone.id = 'compareForm';
  clone.querySelector('.currency-setting')?.remove();
  clone.querySelectorAll('[id]').forEach(element=>element.removeAttribute('id'));
  clone.querySelectorAll('.form-section-title,.form-actions,.form-hint').forEach(element=>element.remove());
  clone.className = 'compare-form';
  clone.querySelectorAll('.form-section').forEach(element=>element.classList.remove('form-section'));
  clone.querySelectorAll('.field').forEach(element=>element.classList.add('compare-field'));
  document.querySelector('#comparePanel').append(clone);
  clone.addEventListener('input',render);
  clone.addEventListener('change',()=>{updateCurrencyUnits(clone);render();});
  fillForm(clone,compareDefaults);
  updateCurrencyUnits(clone);
  compareForm = clone;
  return clone;
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}

function renderSaved() {
  let list = [];
  try { list = JSON.parse(localStorage.getItem('bpr-saved') || '[]'); } catch {}
  const root = document.querySelector('#savedList');
  root.innerHTML = list.length ? list.map(item=>{
    const result = calculate(item,item.currency || 'RON');
    return `<div class="saved-item"><div><strong>${escapeHtml(item.name)}</strong><small>${formatCurrency(result.monthly,item.currency || 'RON')} / lună · ${new Date(item.savedAt).toLocaleDateString('ro-RO')}</small></div><div class="saved-item-actions"><button type="button" data-load="${item.id}">Încarcă</button><button type="button" data-delete="${item.id}" aria-label="Șterge calculul">Șterge</button></div></div>`;
  }).join('') : '<p class="saved-empty">Nu ai salvat încă niciun calcul.</p>';
}

function currentShareUrl() {
  const url = new URL(location.href);
  const primary = readForm(form);
  url.search = '';
  url.searchParams.set('currency',currentCurrency);
  for (const key of fields) url.searchParams.set(key,String(primary[key]));
  if (compareForm && !document.querySelector('#comparePanel').hidden) {
    url.searchParams.set('compare','1');
    const secondary = readForm(compareForm);
    for (const key of fields) url.searchParams.set(`b_${key}`,String(secondary[key]));
  }
  return url.href;
}

async function share() {
  const url = currentShareUrl();
  try { await navigator.clipboard.writeText(url); toast('Linkul calculului a fost copiat.'); }
  catch { prompt('Copiază linkul calculului:',url); }
}

function summaryText() {
  const data = readForm(form), result = calculate(data);
  return `${data.name}: ${formatCurrency(result.monthly)}/lună, ${formatCurrency(result.annual)}/an, ${formatCurrency(result.perKm,currentCurrency,2)}/km. Estimare Bani pe Roți.`;
}

function applySharedState(params) {
  if (!params.has('purchase')) return;
  const requestedCurrency = params.get('currency') || 'RON';
  currentCurrency = ['RON','EUR','GBP','USD'].includes(requestedCurrency) ? requestedCurrency : 'RON';
  document.querySelector('#currencySelect').value = currentCurrency;
  for (const key of fields) if (params.has(key)) form.elements[key].value = params.get(key);
  if (params.get('compare') === '1') {
    const clone = createCompareForm();
    for (const key of fields) if (params.has(`b_${key}`)) clone.elements[key].value = params.get(`b_${key}`);
    document.querySelector('#comparePanel').hidden = false;
    document.querySelector('#toggleCompare').hidden = true;
  }
}

async function refreshRates() {
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem(ratesKey) || 'null'); } catch {}
  if (cached?.rates && cached?.date) {
    Object.assign(ratesPerRON,cached.rates);
    rateDate = cached.date;
  }
  updateRateStatus();
  if (cached?.fetchedAt && Date.now()-cached.fetchedAt < 12*60*60*1000) return;

  try {
    const currencies = ['EUR','GBP','USD'];
    const results = await Promise.all(currencies.map(async currency=>{
      const response = await fetch(`https://api.frankfurter.dev/v2/rate/ron/${currency.toLowerCase()}?providers=ecb`);
      if (!response.ok) throw new Error('Curs indisponibil');
      return response.json();
    }));
    const freshRates = {RON:1};
    for (const result of results) freshRates[result.quote.toUpperCase()] = result.rate;
    Object.assign(ratesPerRON,freshRates);
    rateDate = results[0].date;
    localStorage.setItem(ratesKey,JSON.stringify({rates:freshRates,date:rateDate,fetchedAt:Date.now()}));
  } catch {
    if (!rateDate) rateDate = '';
  }
  updateRateStatus();
  updateCurrencyUnits(form);
  if (compareForm) updateCurrencyUnits(compareForm);
  render();
}

form.addEventListener('input',render);
form.addEventListener('change',()=>{updateCurrencyUnits(form);render();});
form.addEventListener('reset',()=>setTimeout(()=>{
  if (compareForm && ratesPerRON[currentCurrency] && ratesPerRON.RON) convertForm(compareForm,currentCurrency,'RON');
  currentCurrency = 'RON';
  document.querySelector('#currencySelect').value = 'RON';
  updateCurrencyUnits(form);
  render();
},0));

document.querySelector('#currencySelect').addEventListener('change',event=>{
  const next = event.target.value;
  if (!ratesPerRON[next] || !ratesPerRON[currentCurrency]) { event.target.value = currentCurrency; toast('Cursul nu este disponibil momentan.'); return; }
  convertForm(form,currentCurrency,next);
  if (compareForm) convertForm(compareForm,currentCurrency,next);
  currentCurrency = next;
  updateCurrencyUnits(form);
  if (compareForm) updateCurrencyUnits(compareForm);
  render();
});

document.querySelector('#saveScenario').addEventListener('click',()=>{
  const data = readForm(form);
  let list = [];
  try { list = JSON.parse(localStorage.getItem('bpr-saved') || '[]'); } catch {}
  list.unshift({...data,id:crypto.randomUUID(),savedAt:new Date().toISOString()});
  localStorage.setItem('bpr-saved',JSON.stringify(list.slice(0,10)));
  renderSaved();
  document.querySelector('#savedArea').hidden = false;
  toast('Calculul a fost salvat pe acest dispozitiv.');
});

document.querySelector('#savedList').addEventListener('click',event=>{
  const load = event.target.closest('[data-load]');
  const remove = event.target.closest('[data-delete]');
  let list = [];
  try { list = JSON.parse(localStorage.getItem('bpr-saved') || '[]'); } catch {}
  if (load) {
    const item = list.find(entry=>entry.id===load.dataset.load);
    if (!item) return;
    const savedCurrency = item.currency || 'RON';
    if (!ratesPerRON[currentCurrency] || !ratesPerRON[savedCurrency]) {
      currentCurrency = savedCurrency;
      document.querySelector('#currencySelect').value = savedCurrency;
    }
    const copy = {...item};
    if (savedCurrency !== currentCurrency && ratesPerRON[savedCurrency] && ratesPerRON[currentCurrency]) {
      for (const key of moneyFields) copy[key] = convertAmount(Number(copy[key]),savedCurrency,currentCurrency);
    }
    fillForm(form,copy);
    updateCurrencyUnits(form);
    render();
    toast('Calcul încărcat.');
  } else if (remove) {
    list = list.filter(entry=>entry.id!==remove.dataset.delete);
    localStorage.setItem('bpr-saved',JSON.stringify(list));
    renderSaved();
  }
});

document.querySelector('#closeSaved').addEventListener('click',()=>document.querySelector('#savedArea').hidden=true);
document.querySelector('#shareResult').addEventListener('click',share);
document.querySelector('#shareTop').addEventListener('click',share);
document.querySelector('#copySummary').addEventListener('click',async()=>{
  const summary = summaryText();
  try { await navigator.clipboard.writeText(summary); toast('Rezumatul a fost copiat.'); }
  catch { prompt('Copiază rezumatul:',summary); }
});
document.querySelector('#toggleCompare').addEventListener('click',()=>{
  if (!compareForm) createCompareForm();
  document.querySelector('#comparePanel').hidden = false;
  document.querySelector('#toggleCompare').hidden = true;
  render();
  document.querySelector('#compareForm').scrollIntoView({behavior:'smooth',block:'center'});
});
document.querySelector('#hideCompare').addEventListener('click',()=>{
  document.querySelector('#comparePanel').hidden = true;
  document.querySelector('#toggleCompare').hidden = false;
});

const params = new URLSearchParams(location.search);
applySharedState(params);
updateCurrencyUnits(form);
if (compareForm) updateCurrencyUnits(compareForm);
document.querySelector('#yearNow').textContent = new Date().getFullYear();
render();
renderSaved();
refreshRates();

let installPrompt = null;
const installDialog = document.querySelector('#installDialog');
const installButton = document.querySelector('#installApp');
window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();
  installPrompt = event;
});
installButton.addEventListener('click',async()=>{
  if (!installPrompt) { installDialog.showModal(); return; }
  installPrompt.prompt();
  const choice = await installPrompt.userChoice;
  installPrompt = null;
  if (choice.outcome === 'accepted') toast('Bani pe Roți a fost instalat.');
});
document.querySelector('#closeInstall').addEventListener('click',()=>installDialog.close());
installDialog.addEventListener('click',event=>{if(event.target===installDialog)installDialog.close();});
window.addEventListener('appinstalled',()=>toast('Aplicația este gata în Dock sau Applications.'));

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js',{scope:'./'}).catch(()=>{}));
}
