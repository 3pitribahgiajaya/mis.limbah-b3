(()=>{
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rupiah=v=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Number(v||0));
const basePage=window.page;
const addStyle=document.createElement('style');
addStyle.textContent='.module-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.module-grid .full{grid-column:1/-1}.toolbar{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.smallbtn{padding:7px 10px;font-size:12px}.table-wrap{overflow:auto}.status-tag{display:inline-block;padding:4px 8px;border-radius:14px;background:#e8f5f2;color:#087b68;font-size:11px}.hint{font-size:11px;color:#718096}.module-card{background:#fff;border:1px solid #e4eaf0;border-radius:12px;padding:16px;margin:12px 0}@media(max-width:760px){.module-grid{grid-template-columns:1fr}.module-grid .full{grid-column:auto}}';
document.head.appendChild(addStyle);
function ensureCustomerExtras(){
 const form=$('customerForm'); if(!form||$('customerExtras'))return;
 const extras=document.createElement('div');extras.id='customerExtras';extras.className='module-grid full';
 extras.innerHTML='<div><label>Jenis Perusahaan</label><select name="company_type"><option value="">Pilih</option><option>Prospek</option><option>Customer</option><option>Vendor</option></select></div><div><label>NPWP</label><input name="npwp" placeholder="Opsional"></div><div><label>Alamat Lengkap</label><input name="address"></div><div><label>Estimasi Volume per Bulan (kg)</label><input name="estimated_monthly_volume" type="number" min="0" step="0.01" value="0"></div>';
 const notes=form.querySelector('textarea[name="notes"]')?.parentElement;
 if(notes)notes.before(extras); else form.append(extras);
 const act=document.createElement('div');act.className='module-card';act.innerHTML='<h3>Histori Aktivitas & Follow-up</h3><p class="hint">Pilih customer pada daftar untuk mencatat telepon, email, meeting, kunjungan, atau tindak lanjut.</p><div class="module-grid"><div class="full"><label>Customer</label><select id="activityAccount"><option value="">Pilih customer</option></select></div><div><label>Jenis Aktivitas</label><select id="activityType"><option value="call">Telepon</option><option value="whatsapp">WhatsApp</option><option value="email">Email</option><option value="meeting">Meeting</option><option value="visit">Kunjungan</option><option value="other">Lainnya</option></select></div><div><label>Jadwal Follow-up</label><input id="activityFollow" type="datetime-local"></div><div class="full"><label>Ringkasan Aktivitas</label><textarea id="activitySummary" rows="2"></textarea></div><div class="full"><label>Tindakan Berikutnya</label><input id="activityNext" placeholder="Contoh: kirim penawaran / jadwalkan sampling"></div><div class="full"><button type="button" id="saveActivity">Simpan Aktivitas</button></div></div><div id="activityHistory" class="hint">Pilih customer untuk melihat histori.</div>';
 form.parentElement.append(act);
 $('saveActivity').onclick=saveActivity;
}
async function fillAccounts(){
 const {data,error}=await db.from('crm_accounts').select('id,company_name').order('company_name');
 if(error){showMsg('Gagal memuat customer: '+error.message);return}
 $('activityAccount').innerHTML='<option value="">Pilih customer</option>'+(data||[]).map(x=>'<option value="'+x.id+'">'+esc(x.company_name)+'</option>').join('');
 $('activityAccount').onchange=loadActivityHistory;
}
function showMsg(s){const m=$('msg');if(m){m.textContent=s;m.style.display='block'}else alert(s)}
async function loadActivityHistory(){
 const id=$('activityAccount').value;if(!id){$('activityHistory').textContent='Pilih customer untuk melihat histori.';return}
 const {data,error}=await db.from('crm_activities').select('activity_type,activity_at,summary,next_action,next_follow_up_at').eq('account_id',id).order('activity_at',{ascending:false}).limit(30);
 if(error){$('activityHistory').textContent='Gagal memuat histori: '+error.message;return}
 $('activityHistory').innerHTML=(data||[]).map(x=>'<div style="border-top:1px solid #e4eaf0;padding:8px 0"><b>'+esc(x.activity_type)+'</b> · '+esc(new Date(x.activity_at).toLocaleString('id-ID'))+'<br>'+esc(x.summary)+'<br><span class="hint">Berikutnya: '+esc(x.next_action||'—')+' '+(x.next_follow_up_at?' · '+esc(new Date(x.next_follow_up_at).toLocaleString('id-ID')):'')+'</span></div>').join('')||'Belum ada aktivitas.';
}
async function saveActivity(){
 const account_id=$('activityAccount').value,summary=$('activitySummary').value.trim();
 if(!account_id||!summary){showMsg('Pilih customer dan isi ringkasan aktivitas.');return}
 const payload={account_id,activity_type:$('activityType').value,summary,next_action:$('activityNext').value.trim()||null,next_follow_up_at:$('activityFollow').value?new Date($('activityFollow').value).toISOString():null,created_by:user.id};
 const {error}=await db.from('crm_activities').insert(payload);
 if(error){showMsg('Gagal menyimpan aktivitas: '+error.message);return}
 $('activitySummary').value='';$('activityNext').value='';$('activityFollow').value='';
 showMsg('Aktivitas berhasil disimpan.');await loadActivityHistory();
}
async function customerPage(){
 const section=$('customers');if(!section)return;
 ensureCustomerExtras();
 const {data,error}=await db.from('crm_accounts').select('id,company_name,industry,contact_name,phone,lifecycle_status,city,estimated_value,estimated_monthly_volume,owner_id').order('created_at',{ascending:false});
 if(error){showMsg('Gagal memuat customer: '+error.message);return}
 const head=document.querySelector('#customers table thead tr');if(head)head.innerHTML='<th>Perusahaan</th><th>Industri</th><th>PIC</th><th>Telepon</th><th>Status</th><th>Kota</th><th>Potensi Nilai</th><th>Histori</th>';\n $('rows').innerHTML=(data||[]).map(x=>'<tr><td>'+esc(x.company_name)+'</td><td>'+esc(x.industry||'—')+'</td><td>'+esc(x.contact_name||'—')+'</td><td>'+esc(x.phone||'—')+'</td><td><span class="status-tag">'+esc(x.lifecycle_status)+'</span></td><td>'+esc(x.city||'—')+'</td><td>'+rupiah(x.estimated_value)+'</td><td><button class="smallbtn" data-account="'+x.id+'">Aktivitas</button></td></tr>').join('')||'<tr><td colspan="8">Belum ada data</td></tr>';
 document.querySelectorAll('[data-account]').forEach(b=>b.onclick=()=>{$('activityAccount').value=b.dataset.account;loadActivityHistory();$('activityAccount').scrollIntoView({behavior:'smooth',block:'center'})});
 await fillAccounts();
}
async function wastePage(){
 $('dashboard').style.display='none';$('customers').style.display='none';$('placeholder').style.display='none';
 let sec=$('wasteModule');
 if(!sec){sec=document.createElement('section');sec.id='wasteModule';$('placeholder').after(sec)}
 sec.style.display='block';
 const {data:accounts,error:ae}=await db.from('crm_accounts').select('id,company_name').order('company_name');
 if(ae){showMsg('Gagal memuat customer: '+ae.message);return}
 sec.innerHTML='<div class="module-card"><h3>Tambah Data Limbah</h3><form id="wasteForm" class="module-grid"><div class="full"><label>Customer *</label><select name="account_id" required><option value="">Pilih customer</option>'+(accounts||[]).map(a=>'<option value="'+a.id+'">'+esc(a.company_name)+'</option>').join('')+'</select></div><div><label>Nama Limbah *</label><input name="waste_name" required placeholder="Contoh: sludge berminyak"></div><div><label>Kategori *</label><select name="waste_category"><option>B3</option><option>Non-B3</option><option>Infeksius</option></select></div><div><label>Kode Limbah</label><input name="waste_code" placeholder="Isi sesuai dokumen/identifikasi yang tervalidasi"></div><div><label>Bentuk Fisik</label><select name="physical_form"><option value="">Pilih</option><option>Padat</option><option>Cair</option><option>Lumpur/Sludge</option><option>Gas</option><option>Campuran</option></select></div><div><label>Karakteristik</label><input name="characteristics" placeholder="Contoh: mudah menyala, korosif (jika teridentifikasi)"></div><div><label>Jenis Kemasan</label><select name="packaging_type"><option value="">Pilih</option><option>Drum 200 L</option><option>IBC 1000 L</option><option>Jumbo Bag</option><option>Jerigen</option><option>Bulk/Tangki</option><option>Lainnya</option></select></div><div><label>Jumlah *</label><input name="estimated_quantity" type="number" min="0" step="0.01" value="0" required></div><div><label>Satuan *</label><select name="unit"><option>kg</option><option>ton</option><option>liter</option><option>drum</option><option>IBC</option><option>m3</option></select></div><div><label>Densitas (kg/L)</label><input name="density_kg_per_l" type="number" min="0" step="0.0001" placeholder="Wajib untuk estimasi konversi volume ke kg"></div><div class="full"><label>Jasa yang Dibutuhkan</label><div class="toolbar"><label><input type="checkbox" name="svc" value="Pengangkutan" style="width:auto"> Pengangkutan</label><label><input type="checkbox" name="svc" value="Pengolahan" style="width:auto"> Pengolahan</label><label><input type="checkbox" name="svc" value="Pemanfaatan" style="width:auto"> Pemanfaatan</label></div></div><div class="full"><label>Catatan / Informasi Teknis</label><textarea name="notes" rows="2"></textarea></div><div class="full"><div class="hint" id="wasteConversion">Konversi kg akan dihitung jika satuan berbasis volume dan densitas diisi. Nilai konversi merupakan estimasi, bukan hasil penimbangan.</div><button>Simpan Data Limbah</button></div></form></div><div class="module-card"><div class="toolbar" style="justify-content:space-between"><h3>Database Limbah Customer</h3><input id="wasteSearch" placeholder="Cari customer / nama limbah" style="max-width:240px"></div><div class="table-wrap"><table><thead><tr><th>Customer</th><th>Nama Limbah</th><th>Kategori</th><th>Kode</th><th>Kemasan</th><th>Jumlah</th><th>Estimasi kg</th><th>Jasa</th></tr></thead><tbody id="wasteRows"></tbody></table></div></div>';
 const form=$('wasteForm'),qty=form.elements.estimated_quantity,unit=form.elements.unit,density=form.elements.density_kg_per_l,conv=$('wasteConversion');
 function kg(){const q=Number(qty.value||0),d=Number(density.value||0),u=unit.value;let n=null;if(u==='kg')n=q;else if(u==='ton')n=q*1000;else if(d>0){if(u==='liter')n=q*d;else if(u==='m3')n=q*1000*d;else if(u==='drum')n=q*200*d;else if(u==='IBC')n=q*1000*d}conv.textContent=n===null?'Estimasi kg belum dapat dihitung. Isi densitas untuk satuan volume/kemasan.':'Estimasi berat: '+n.toLocaleString('id-ID',{maximumFractionDigits:2})+' kg (bukan hasil penimbangan).';return n}
 [qty,unit,density].forEach(el=>el.addEventListener('input',kg));unit.addEventListener('change',kg);
 form.onsubmit=async e=>{e.preventDefault();const f=new FormData(form),u=f.get('unit'),q=Number(f.get('estimated_quantity')||0),d=Number(f.get('density_kg_per_l')||0);if(['liter','m3','drum','IBC'].includes(u)&&!d){if(!confirm('Densitas belum diisi. Data tetap disimpan tanpa estimasi kg?'))return}
 const payload={account_id:f.get('account_id'),waste_name:f.get('waste_name').trim(),waste_category:f.get('waste_category'),waste_code:f.get('waste_code')||null,physical_form:f.get('physical_form')||null,characteristics:f.get('characteristics')||null,packaging_type:f.get('packaging_type')||null,estimated_quantity:q,unit:u,density_kg_per_l:d||null,proposed_service:[...form.querySelectorAll('input[name="svc"]:checked')].map(x=>x.value),notes:f.get('notes')||null,created_by:user.id};
 const {error}=await db.from('crm_waste_streams').insert(payload);if(error){showMsg('Gagal menyimpan data limbah: '+error.message);return}showMsg('Data limbah berhasil disimpan.');form.reset();kg();await loadWasteRows()
 };
 $('wasteSearch').oninput=loadWasteRows;await loadWasteRows();
}
async function loadWasteRows(){
 const {data,error}=await db.from('crm_waste_streams').select('id,waste_name,waste_code,waste_category,packaging_type,estimated_quantity,unit,density_kg_per_l,proposed_service,crm_accounts(company_name)').order('created_at',{ascending:false});
 if(error){showMsg('Gagal memuat data limbah: '+error.message);return}
 const s=($('wasteSearch')?.value||'').toLowerCase();
 const rows=(data||[]).filter(x=>(x.waste_name+' '+(x.crm_accounts?.company_name||'')).toLowerCase().includes(s));
 $('wasteRows').innerHTML=rows.map(x=>{let q=Number(x.estimated_quantity||0),u=x.unit,n=u==='kg'?q:u==='ton'?q*1000:x.density_kg_per_l? q*Number(x.density_kg_per_l)*(u==='liter'?1:u==='m3'?1000:u==='drum'?200:u==='IBC'?1000:1):null;return '<tr><td>'+esc(x.crm_accounts?.company_name)+'</td><td>'+esc(x.waste_name)+'</td><td>'+esc(x.waste_category)+'</td><td>'+esc(x.waste_code||'—')+'</td><td>'+esc(x.packaging_type||'—')+'</td><td>'+q.toLocaleString('id-ID')+' '+esc(u)+'</td><td>'+(n===null?'—':n.toLocaleString('id-ID',{maximumFractionDigits:2})+' kg')+'</td><td>'+esc((x.proposed_service||[]).join(', ')||'—')+'</td></tr>'}).join('')||'<tr><td colspan="8">Belum ada data limbah.</td></tr>';
}
window.page=function(p){
 if(p==='waste'){ $('title').textContent='Data Limbah';$('sub').textContent='Master limbah B3, Non-B3, dan infeksius';wastePage();return}
 const w=$('wasteModule');if(w)w.style.display='none';
 if(p==='customers'){basePage(p);setTimeout(customerPage,150);return}
 basePage(p);
};
document.addEventListener('DOMContentLoaded',()=>{const f=$('customerForm');if(f){f.addEventListener('submit',()=>setTimeout(customerPage,500));}});
})();