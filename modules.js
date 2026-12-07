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
 const head=document.querySelector('#customers table thead tr');if(head)head.innerHTML='<th>Perusahaan</th><th>Industri</th><th>PIC</th><th>Telepon</th><th>Status</th><th>Kota</th><th>Potensi Nilai</th><th>Histori</th>';
 $('rows').innerHTML=(data||[]).map(x=>'<tr><td>'+esc(x.company_name)+'</td><td>'+esc(x.industry||'—')+'</td><td>'+esc(x.contact_name||'—')+'</td><td>'+esc(x.phone||'—')+'</td><td><span class="status-tag">'+esc(x.lifecycle_status)+'</span></td><td>'+esc(x.city||'—')+'</td><td>'+rupiah(x.estimated_value)+'</td><td><button class="smallbtn" data-account="'+x.id+'">Aktivitas</button></td></tr>').join('')||'<tr><td colspan="8">Belum ada data</td></tr>';
 document.querySelectorAll('[data-account]').forEach(b=>b.onclick=()=>{$('activityAccount').value=b.dataset.account;loadActivityHistory();$('activityAccount').scrollIntoView({behavior:'smooth',block:'center'})});
 await fillAccounts();
}
async function wastePage(){
 $('dashboard').style.display='none';$('customers').style.display='none';$('placeholder').style.display='none';
 const samplingSection=$('samplingModule');if(samplingSection)samplingSection.style.display='none';
 let sec=$('wasteModule');
 if(!sec){sec=document.createElement('section');sec.id='wasteModule';$('placeholder').after(sec)}
 sec.style.display='block';
 const [{data:accounts,error:ae},{data:regs,error:re}]=await Promise.all([db.from('crm_accounts').select('id,company_name').order('company_name'),db.from('crm_registrations').select('id,registration_number,account_id,crm_accounts(company_name)').order('created_at',{ascending:false})]);
 if(ae||re){showMsg('Gagal memuat referensi: '+(ae?.message||re?.message));return}
 sec.innerHTML='<div class="module-card"><h3>Tambah Data Limbah</h3><form id="wasteForm" class="module-grid"><input type="hidden" name="edit_id" value=""><div class="full"><label>No. Registrasi *</label><select name="registration_id" id="wasteRegistration" required><option value="">Pilih registrasi</option>'+(regs||[]).map(r=>'<option value="'+r.id+'" data-account="'+r.account_id+'">'+esc(r.registration_number)+' — '+esc(r.crm_accounts?.company_name||'')+'</option>').join('')+'</select></div><div class="full"><label>Customer *</label><select name="account_id" id="wasteAccount" required><option value="">Pilih customer</option>'+(accounts||[]).map(a=>'<option value="'+a.id+'">'+esc(a.company_name)+'</option>').join('')+'</select></div><div><label>Nama Limbah *</label><input name="waste_name" required placeholder="Contoh: sludge berminyak"></div><div><label>Kategori *</label><select name="waste_category"><option>B3</option><option>Non-B3</option><option>Infeksius</option></select></div><div><label>Kode Limbah</label><input name="waste_code" placeholder="Isi sesuai dokumen/identifikasi yang tervalidasi"></div><div><label>Bentuk Fisik</label><select name="physical_form"><option value="">Pilih</option><option>Padat</option><option>Cair</option><option>Lumpur/Sludge</option><option>Gas</option><option>Campuran</option></select></div><div><label>Karakteristik</label><input name="characteristics" placeholder="Contoh: mudah menyala, korosif (jika teridentifikasi)"></div><div><label>Jenis Kemasan</label><select name="packaging_type"><option value="">Pilih</option><option>Drum 200 L</option><option>IBC 1000 L</option><option>Jumbo Bag</option><option>Jerigen</option><option>Bulk/Tangki</option><option>Lainnya</option></select></div><div><label>Jumlah *</label><input name="estimated_quantity" type="number" min="0" step="0.01" value="0" required></div><div><label>Satuan *</label><select name="unit"><option>kg</option><option>ton</option><option>liter</option><option>drum</option><option>IBC</option><option>m3</option></select></div><div><label>Densitas (kg/L)</label><input name="density_kg_per_l" type="number" min="0" step="0.0001" placeholder="Wajib untuk estimasi konversi volume ke kg"></div><div class="full"><label>Jasa yang Dibutuhkan</label><div class="toolbar"><label><input type="checkbox" name="svc" value="Pengangkutan" style="width:auto"> Pengangkutan</label><label><input type="checkbox" name="svc" value="Pengolahan" style="width:auto"> Pengolahan</label><label><input type="checkbox" name="svc" value="Pemanfaatan" style="width:auto"> Pemanfaatan</label></div></div><div class="full"><label>Catatan / Informasi Teknis</label><textarea name="notes" rows="2"></textarea></div><div class="full"><div class="hint" id="wasteConversion">Konversi kg akan dihitung jika satuan berbasis volume dan densitas diisi. Nilai konversi merupakan estimasi, bukan hasil penimbangan.</div><button>Simpan Data Limbah</button></div></form></div><div class="module-card"><div class="toolbar" style="justify-content:space-between"><h3>Database Limbah Customer</h3><input id="wasteSearch" placeholder="Cari customer / nama limbah" style="max-width:240px"></div><div class="table-wrap"><table><thead><tr><th>Customer</th><th>Nama Limbah</th><th>Kategori</th><th>Kode</th><th>Kemasan</th><th>Jumlah</th><th>Estimasi kg</th><th>Jasa</th><th>Aksi</th></tr></thead><tbody id="wasteRows"></tbody></table></div></div>';
 const form=$('wasteForm'),qty=form.elements.estimated_quantity,unit=form.elements.unit,density=form.elements.density_kg_per_l,conv=$('wasteConversion');
 $('wasteRegistration').onchange=()=>{$('wasteAccount').value=$('wasteRegistration').selectedOptions[0]?.dataset.account||''};
 function kg(){const q=Number(qty.value||0),d=Number(density.value||0),u=unit.value;let n=null;if(u==='kg')n=q;else if(u==='ton')n=q*1000;else if(d>0){if(u==='liter')n=q*d;else if(u==='m3')n=q*1000*d;else if(u==='drum')n=q*200*d;else if(u==='IBC')n=q*1000*d}conv.textContent=n===null?'Estimasi kg belum dapat dihitung. Isi densitas untuk satuan volume/kemasan.':'Estimasi berat: '+n.toLocaleString('id-ID',{maximumFractionDigits:2})+' kg (bukan hasil penimbangan).';return n}
 [qty,unit,density].forEach(el=>el.addEventListener('input',kg));unit.addEventListener('change',kg);
 form.onsubmit=async e=>{e.preventDefault();const f=new FormData(form),u=f.get('unit'),q=Number(f.get('estimated_quantity')||0),d=Number(f.get('density_kg_per_l')||0);if(['liter','m3','drum','IBC'].includes(u)&&!d){if(!confirm('Densitas belum diisi. Data tetap disimpan tanpa estimasi kg?'))return}
 const payload={registration_id:f.get('registration_id'),account_id:f.get('account_id'),waste_name:f.get('waste_name').trim(),waste_category:f.get('waste_category'),waste_code:f.get('waste_code')||null,physical_form:f.get('physical_form')||null,characteristics:f.get('characteristics')||null,packaging_type:f.get('packaging_type')||null,estimated_quantity:q,unit:u,density_kg_per_l:d||null,proposed_service:[...form.querySelectorAll('input[name="svc"]:checked')].map(x=>x.value),notes:f.get('notes')||null,created_by:user.id};
 const editId=f.get('edit_id');const result=editId?await db.from('crm_waste_streams').update(payload).eq('id',editId):await db.from('crm_waste_streams').insert(payload);if(result.error){showMsg('Gagal menyimpan data limbah: '+result.error.message);return}showMsg(editId?'Data limbah berhasil diperbarui.':'Data limbah berhasil disimpan.');form.reset();form.elements.edit_id.value='';form.querySelector('button[type=submit],button:not([type])').textContent='Simpan Data Limbah';kg();await loadWasteRows()
 };
 $('wasteSearch').oninput=loadWasteRows;await loadWasteRows();
 sec.addEventListener('click',async ev=>{const del=ev.target.closest('[data-delete-waste]');if(del){if(!confirm('Hapus data limbah ini? Jika sudah dipakai transaksi, database akan menolak penghapusan.'))return;const {error}=await db.from('crm_waste_streams').delete().eq('id',del.dataset.deleteWaste);if(error){showMsg('Tidak dapat menghapus data limbah: '+error.message);return}showMsg('Data limbah berhasil dihapus.');await loadWasteRows();return}const b=ev.target.closest('[data-edit-waste]');if(!b)return;const {data:x,error}=await db.from('crm_waste_streams').select('*').eq('id',b.dataset.editWaste).single();if(error){showMsg('Gagal membuka data: '+error.message);return}const f=$('wasteForm');for(const k of ['registration_id','account_id','waste_name','waste_category','waste_code','physical_form','characteristics','packaging_type','estimated_quantity','unit','density_kg_per_l','notes'])if(f.elements[k])f.elements[k].value=x[k]??'';f.elements.edit_id.value=x.id;f.querySelectorAll('input[name="svc"]').forEach(el=>el.checked=(x.proposed_service||[]).includes(el.value));f.querySelector('button[type=submit],button:not([type])').textContent='Simpan Perubahan Limbah';kg();f.scrollIntoView({behavior:'smooth',block:'start'});});
}

async function samplingPage(){
 $('dashboard').style.display='none';$('customers').style.display='none';$('placeholder').style.display='none';
 const wasteSection=$('wasteModule');if(wasteSection)wasteSection.style.display='none';
 let sec=$('samplingModule');if(!sec){sec=document.createElement('section');sec.id='samplingModule';$('placeholder').after(sec)}sec.style.display='block';
 const {data:accounts,error:ae}=await db.from('crm_accounts').select('id,company_name').order('company_name');
 const {data:wastes,error:we}=await db.from('crm_waste_streams').select('id,account_id,registration_id,waste_name,waste_category,unit').order('created_at',{ascending:false});
 const {data:regs,error:re}=await db.from('crm_registrations').select('id,registration_number,account_id,status,crm_accounts(company_name)').order('created_at',{ascending:false});
 if(ae||we||re){showMsg('Gagal memuat data referensi sampling: '+(ae?.message||we?.message||re?.message));return}
 sec.innerHTML='<div class="module-card"><h3>Jadwalkan Sampling & Laboratorium</h3><form id="samplingForm" class="module-grid"><div class="full"><label>No. Registrasi *</label><select name="registration_id" id="samplingRegistration" required><option value="">Pilih registrasi</option>'+(regs||[]).map(r=>'<option value="'+r.id+'" data-account="'+r.account_id+'">'+esc(r.registration_number)+' — '+esc(r.crm_accounts?.company_name||'')+'</option>').join('')+'</select></div><div class="full"><label>Customer *</label><select name="account_id" id="samplingAccount" required><option value="">Pilih customer</option>'+(accounts||[]).map(a=>'<option value="'+a.id+'">'+esc(a.company_name)+'</option>').join('')+'</select></div><div class="full"><label>Jenis Limbah *</label><select name="waste_stream_id" id="samplingWaste"><option value="">Pilih customer terlebih dahulu</option></select></div><div><label>Nomor Sampling</label><input name="sampling_number" placeholder="Nomor internal"></div><div><label>Jadwal Sampling</label><input name="scheduled_at" type="datetime-local"></div><div><label>Petugas Sampling</label><input name="sampler_name"></div><div><label>Laboratorium</label><input name="laboratory_name"></div><div class="full"><label>Parameter Uji (pisahkan dengan koma)</label><textarea name="test_parameters" rows="2" placeholder="Contoh: pH, kadar air, flash point"></textarea><p class="hint">Parameter ditentukan sesuai karakteristik limbah, tujuan pengujian, dan kebutuhan laboratorium.</p></div><div class="full"><label>Catatan</label><textarea name="result_summary" rows="2"></textarea></div><div class="full"><button>Simpan Jadwal Sampling</button></div></form></div><div class="module-card"><h3>Daftar Sampling & Hasil Lab</h3><div class="table-wrap"><table><thead><tr><th>No. Registrasi</th><th>Customer</th><th>Limbah</th><th>No. Sampling</th><th>Jadwal</th><th>Petugas</th><th>Laboratorium</th><th>Status</th><th>Parameter</th><th>Hasil Uji & Rekomendasi</th></tr></thead><tbody id="samplingRows"></tbody></table></div></div>';
 const wa= $('samplingWaste'), ac=$('samplingAccount');
 function fillWaste(){const rid=regSel.value;wa.innerHTML='<option value="">Pilih jenis limbah</option>'+(wastes||[]).filter(w=>w.account_id===ac.value&&(w.registration_id===rid)).map(w=>'<option value="'+w.id+'">'+esc(w.waste_name)+' ('+esc(w.waste_category)+')</option>').join('')}
 ac.onchange=fillWaste;const regSel=$('samplingRegistration');regSel.onchange=()=>{const opt=regSel.selectedOptions[0];if(opt?.dataset.account){ac.value=opt.dataset.account;fillWaste()}};fillWaste();
 $('samplingForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const params=String(f.get('test_parameters')||'').split(',').map(x=>x.trim()).filter(Boolean).map(name=>({name}));const payload={registration_id:f.get('registration_id'),account_id:f.get('account_id'),waste_stream_id:f.get('waste_stream_id')||null,sampling_number:f.get('sampling_number')||null,scheduled_at:f.get('scheduled_at')?new Date(f.get('scheduled_at')).toISOString():null,sampler_name:f.get('sampler_name')||null,laboratory_name:f.get('laboratory_name')||null,test_parameters:params,result_summary:f.get('result_summary')||null,status:'planned',created_by:user.id};const {error}=await db.from('crm_sampling').insert(payload);if(error){showMsg('Gagal menyimpan jadwal sampling: '+error.message);return}showMsg('Jadwal sampling berhasil disimpan dan Progress diperbarui.');e.currentTarget.reset();fillWaste();await loadSamplingRows()};
 await loadSamplingRows();
}
async function loadSamplingRows(){
 const {data,error}=await db.from('crm_sampling').select('id,registration_id,sampling_number,scheduled_at,sampler_name,laboratory_name,status,test_parameters,result_summary,result_file_path,technical_recommendation,crm_accounts(company_name),crm_waste_streams(waste_name),crm_registrations(registration_number)').order('created_at',{ascending:false});
 if(error){showMsg('Gagal memuat sampling: '+error.message);return}
 $('samplingRows').innerHTML=(data||[]).map(x=>'<tr><td>'+esc(x.crm_registrations?.registration_number||'—')+'</td><td>'+esc(x.crm_accounts?.company_name||'—')+'</td><td>'+esc(x.crm_waste_streams?.waste_name||'—')+'</td><td>'+esc(x.sampling_number||'—')+'</td><td>'+(x.scheduled_at?esc(new Date(x.scheduled_at).toLocaleString('id-ID')):'—')+'</td><td>'+esc(x.sampler_name||'—')+'</td><td>'+esc(x.laboratory_name||'—')+'</td><td><select data-status="'+x.id+'" class="smallbtn">'+['planned','scheduled','sampled','testing','completed','rejected','cancelled'].map(s=>'<option value="'+s+'" '+(x.status===s?'selected':'')+'>'+s+'</option>').join('')+'</select></td><td>'+esc((x.test_parameters||[]).map(p=>p.name||p).join(', '))+'</td><td style="min-width:250px"><textarea data-result="'+x.id+'" rows="2" placeholder="Hasil uji / ringkasan">'+esc(x.result_summary||'')+'</textarea><textarea data-rec="'+x.id+'" rows="2" placeholder="Rekomendasi teknis">'+esc(x.technical_recommendation||'')+'</textarea><button type="button" class="smallbtn" data-save-sampling="'+x.id+'">Simpan hasil</button><hr><input type="file" accept="application/pdf,.pdf" data-pdf="'+x.id+'"><button type="button" class="smallbtn" data-upload-pdf="'+x.id+'">Upload PDF lab</button>'+(x.result_file_path?'<button type="button" class="smallbtn" data-view-pdf="'+x.id+'" data-path="'+esc(x.result_file_path)+'">Buka PDF tersimpan</button>':'<small>Belum ada PDF</small>')+'</td></tr>').join('')||'<tr><td colspan="9">Belum ada jadwal sampling.</td></tr>';
 document.querySelectorAll('[data-save-sampling]').forEach(b=>b.onclick=async()=>{const id=b.dataset.saveSampling;const result=document.querySelector('[data-result="'+id+'"]').value.trim();const recommendation=document.querySelector('[data-rec="'+id+'"]').value.trim();const status=document.querySelector('[data-status="'+id+'"]').value;const {data:sample}=await db.from('crm_sampling').select('registration_id').eq('id',id).single();const {error}=await db.from('crm_sampling').update({result_summary:result||null,technical_recommendation:recommendation||null,status,updated_at:new Date().toISOString()}).eq('id',id);if(error){showMsg('Gagal menyimpan hasil: '+error.message);return}showMsg('Hasil dan status sampling berhasil diperbarui.');await loadSamplingRows()});
 document.querySelectorAll('[data-upload-pdf]').forEach(b=>b.onclick=async()=>{const id=b.dataset.uploadPdf;const input=document.querySelector('[data-pdf="'+id+'"]');const file=input.files?.[0];if(!file){showMsg('Pilih file PDF hasil laboratorium terlebih dahulu.');return}if(file.type!=='application/pdf'&&!file.name.toLowerCase().endsWith('.pdf')){showMsg('File harus berformat PDF.');return}if(file.size>10*1024*1024){showMsg('Ukuran PDF maksimal 10 MB.');return}b.disabled=true;b.textContent='Mengunggah...';try{const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,'_');const path=id+'/'+Date.now()+'-'+safe;const {error:upErr}=await db.storage.from('lab-results').upload(path,file,{contentType:'application/pdf',upsert:false});if(upErr)throw upErr;const {error:dbErr}=await db.from('crm_sampling').update({result_file_path:path,updated_at:new Date().toISOString()}).eq('id',id);if(dbErr)throw dbErr;showMsg('PDF hasil laboratorium berhasil diunggah.');await loadSamplingRows()}catch(err){showMsg('Upload PDF gagal: '+err.message)}finally{b.disabled=false;b.textContent='Upload PDF lab'}});
 document.querySelectorAll('[data-view-pdf]').forEach(b=>b.onclick=async()=>{const {data,error}=await db.storage.from('lab-results').createSignedUrl(b.dataset.path,300);if(error){showMsg('Tidak dapat membuka PDF: '+error.message);return}window.open(data.signedUrl,'_blank','noopener')});
}

async function loadWasteRows(){
 const {data,error}=await db.from('crm_waste_streams').select('id,registration_id,account_id,waste_name,waste_code,waste_category,physical_form,characteristics,packaging_type,estimated_quantity,unit,density_kg_per_l,proposed_service,notes,crm_accounts(company_name)').order('created_at',{ascending:false});
 if(error){showMsg('Gagal memuat data limbah: '+error.message);return}
 const s=($('wasteSearch')?.value||'').toLowerCase();
 const rows=(data||[]).filter(x=>(x.waste_name+' '+(x.crm_accounts?.company_name||'')).toLowerCase().includes(s));
 $('wasteRows').innerHTML=rows.map(x=>{let q=Number(x.estimated_quantity||0),u=x.unit,n=u==='kg'?q:u==='ton'?q*1000:x.density_kg_per_l? q*Number(x.density_kg_per_l)*(u==='liter'?1:u==='m3'?1000:u==='drum'?200:u==='IBC'?1000:1):null;return '<tr><td>'+esc(x.crm_accounts?.company_name)+'</td><td>'+esc(x.waste_name)+'</td><td>'+esc(x.waste_category)+'</td><td>'+esc(x.waste_code||'—')+'</td><td>'+esc(x.packaging_type||'—')+'</td><td>'+q.toLocaleString('id-ID')+' '+esc(u)+'</td><td>'+(n===null?'—':n.toLocaleString('id-ID',{maximumFractionDigits:2})+' kg')+'</td><td>'+esc((x.proposed_service||[]).join(', ')||'—')+'</td><td><button type="button" class="smallbtn" data-edit-waste="'+x.id+'">Edit</button> <button type="button" class="smallbtn" data-delete-waste="'+x.id+'">Hapus</button></td></tr>'}).join('')||'<tr><td colspan="8">Belum ada data limbah.</td></tr>';
}
window.page=function(p){
 if(p==='waste'){ $('title').textContent='Data Limbah';$('sub').textContent='Master limbah B3, Non-B3, dan infeksius';wastePage();return}
 if(p==='sampling'){ $('title').textContent='Sampling & Lab';$('sub').textContent='Jadwal sampling, parameter uji, dan hasil laboratorium';samplingPage();return}
 const sm=$('samplingModule');if(sm)sm.style.display='none';
 const w=$('wasteModule');if(w)w.style.display='none';
 if(p==='customers'){basePage(p);setTimeout(customerPage,150);return}
 basePage(p);
};
document.addEventListener('DOMContentLoaded',()=>{const f=$('customerForm');if(f){f.addEventListener('submit',()=>setTimeout(customerPage,500));}});
})();

/* BENAI_SEARCHABLE_SELECT_V1: searchable dropdown for master/reference selects */
(function(){
 const style=document.createElement('style');
 style.textContent='.benai-combo{position:relative;width:100%}.benai-combo-input{width:100%;min-height:44px;background:#fff}.benai-combo-list{position:absolute;z-index:9999;top:calc(100% + 4px);left:0;right:0;max-height:260px;overflow:auto;background:#fff;border:1px solid #d7e0e8;border-radius:12px;box-shadow:0 12px 28px rgba(16,42,67,.18);display:none}.benai-combo.open .benai-combo-list{display:block}.benai-combo-option{padding:12px;border-bottom:1px solid #edf1f4;cursor:pointer;line-height:1.35}.benai-combo-option:last-child{border-bottom:0}.benai-combo-option.active,.benai-combo-option:active{background:#e8f4ef}.benai-combo-empty{padding:12px;color:#9b2c2c;font-size:13px}.benai-combo-hint{font-size:11px;color:#718096;margin-top:4px}select.benai-native-select{position:absolute!important;width:1px!important;height:1px!important;opacity:0!important;pointer-events:none!important;left:-10000px!important}';
 document.head.appendChild(style);
 const shouldEnhance=s=>{
  if(!s||s.dataset.benaiCombo||s.multiple||s.disabled||s.closest('[data-no-autocomplete]'))return false;
  const key=((s.id||'')+' '+(s.name||'')).toLowerCase();
  const ref=/(account|customer|registration|regist|waste|limbah|facility|fasilitas|laboratory|lab|approver|pic|vehicle|armada|driver|pengemudi|master)/.test(key);
  return ref||s.options.length>=6;
 };
 function enhance(s){
  if(!shouldEnhance(s))return;
  s.dataset.benaiCombo='1';const required=s.required;s.required=false;s.classList.add('benai-native-select');
  const wrap=document.createElement('div');wrap.className='benai-combo';
  const input=document.createElement('input');input.type='text';input.className='benai-combo-input';input.autocomplete='off';input.placeholder=s.selectedOptions[0]?.textContent?.trim()||'Ketik untuk mencari...';input.setAttribute('aria-label','Cari pilihan');
  if(required)input.required=true;
  const list=document.createElement('div');list.className='benai-combo-list';list.setAttribute('role','listbox');
  s.parentNode.insertBefore(wrap,s);wrap.append(input,list);wrap.append(s);
  const options=()=>Array.from(s.options).filter(o=>o.value&&!o.disabled);
  function render(q=''){
   const term=q.trim().toLocaleLowerCase('id');const found=options().filter(o=>o.textContent.toLocaleLowerCase('id').includes(term)).slice(0,80);
   list.innerHTML=found.length?found.map((o,i)=>'<div class="benai-combo-option" role="option" data-value="'+String(o.value).replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'" data-index="'+i+'">'+o.textContent.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')+'</div>').join(''):'<div class="benai-combo-empty">Data tidak ditemukan. Periksa Master Data atau kata kunci.</div>';
   wrap.classList.add('open');
  }
  function choose(value){s.value=value;const opt=s.selectedOptions[0];input.value=opt?opt.textContent.trim():'';input.setCustomValidity('');wrap.classList.remove('open');s.dispatchEvent(new Event('change',{bubbles:true}));s.dispatchEvent(new Event('input',{bubbles:true}));}
  input.addEventListener('focus',()=>render(input.value));input.addEventListener('input',()=>{s.value='';input.setCustomValidity(required?'Pilih salah satu data dari daftar.':'');render(input.value)});
  list.addEventListener('click',e=>{const item=e.target.closest('[data-value]');if(item)choose(item.dataset.value)});
  input.addEventListener('keydown',e=>{if(e.key==='Escape'){wrap.classList.remove('open');return}if(e.key==='Enter'){const first=list.querySelector('[data-value]');if(first){e.preventDefault();choose(first.dataset.value)}}});
  document.addEventListener('click',e=>{if(!wrap.contains(e.target))wrap.classList.remove('open')});
  s.addEventListener('change',()=>{const opt=s.selectedOptions[0];if(opt)input.value=opt.textContent.trim();else if(!input.matches(':focus'))input.value=''});
  if(s.value)input.value=s.selectedOptions[0]?.textContent.trim()||'';
  const observer=new MutationObserver(()=>{if(s.value&&s.selectedOptions[0])input.value=s.selectedOptions[0].textContent.trim()});
  observer.observe(s,{childList:true,subtree:true});
 }
 function scan(root){if(root.matches?.('select'))enhance(root);root.querySelectorAll?.('select').forEach(enhance)}
 const start=()=>{scan(document);new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1)scan(n)}))).observe(document.body,{childList:true,subtree:true})};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
