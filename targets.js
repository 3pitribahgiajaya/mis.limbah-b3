(()=>{
const months=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const money=n=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Number(n||0));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let targetYear=new Date().getFullYear();
function showMessage(s){const m=document.getElementById('msg');if(m){m.textContent=s;m.style.display='block'}}
function getSection(){let s=document.getElementById('targetsModule');if(!s){s=document.createElement('section');s.id='targetsModule';s.style.display='none';document.querySelector('main.main').appendChild(s)}return s}
async function getActuals(year){
 const from=year+'-01-01',to=(year+1)+'-01-01';
 const q=await db.from('crm_invoice_actuals').select('invoice_date,revenue_amount').gte('invoice_date',from).lt('invoice_date',to);
 if(q.error)throw q.error;
 const monthly=Array(12).fill(0);
 for(const r of (q.data||[])){const m=Number(String(r.invoice_date).slice(5,7))-1;if(m>=0&&m<12)monthly[m]+=Number(r.revenue_amount||0)}
 return monthly;
}
async function renderTargets(year){
 const s=getSection();s.style.display='block';const canEdit=['admin','director'].includes(member?.role);
 try{
  const a=await db.from('crm_target_settings').select('*').eq('fiscal_year',year).eq('scope','national').maybeSingle();
  if(a.error)throw a.error;
  const cfg=a.data;
  let rows=[];
  if(cfg){const b=await db.from('crm_target_monthly').select('month,target_amount').eq('setting_id',cfg.id).order('month');if(b.error)throw b.error;rows=b.data||[]}
  const actuals=await getActuals(year);
  const actualTotal=actuals.reduce((x,y)=>x+y,0);
  const amount=Number(cfg?.target_amount||0);
  const targetTotal=rows.reduce((n,r)=>n+Number(r.target_amount||0),0);
  const attainment=amount>0?actualTotal/amount*100:0;
  s.innerHTML='<div class="card"><div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap"><div><h3>Target Penjualan Nasional</h3><p class="muted">Target dan realisasi dipisahkan per tahun fiskal</p></div><div><label>Tahun</label><select id="targetYear">'+Array.from({length:9},(_,i)=>new Date().getFullYear()-3+i).map(y=>'<option value="'+y+'" '+(y===year?'selected':'')+'>'+y+'</option>').join('')+'</select></div></div><div class="metrics"><div class="card"><span class="muted">Target Tahunan</span><div class="metric">'+money(amount)+'</div></div><div class="card"><span class="muted">Realisasi Sumber Excel</span><div class="metric">'+money(actualTotal)+'</div></div><div class="card"><span class="muted">Pencapaian</span><div class="metric">'+(amount>0?attainment.toFixed(2)+'%':'Belum ada target')+'</div></div><div class="card"><span class="muted">Distribusi Target</span><div class="metric">'+money(targetTotal)+'</div></div></div></div><div class="card"><h3>Target dan Realisasi Bulanan</h3><div class="table"><table><thead><tr><th>Bulan</th><th>Target</th><th>Realisasi</th><th>Pencapaian</th></tr></thead><tbody>'+months.map((m,i)=>{const r=rows.find(x=>Number(x.month)===i+1);const t=Number(r?.target_amount||0),v=actuals[i];return '<tr><td>'+m+'</td><td>'+money(t)+'</td><td>'+money(v)+'</td><td>'+(t>0?(v/t*100).toFixed(1)+'%':'—')+'</td></tr>'}).join('')+'</tbody></table></div><p class="muted">Realisasi berasal dari ringkasan Net Change Excel. Nomor dan status invoice tidak divalidasi.</p></div>'+(canEdit?'<div class="card"><h3>Atur Target Tahun '+year+'</h3><p class="muted">'+(cfg?'Perubahan hanya berlaku untuk tahun '+year+'.':'Belum ada target untuk tahun ini. Masukkan target baru; target tahun lain tidak akan disalin otomatis.')+'</p><form id="targetForm" class="form"><div><label>Target Tahunan (Rp)</label><input name="amount" type="number" min="1" step="1" required value="'+(cfg?cfg.target_amount:'')+'" placeholder="Masukkan target tahun '+year+'"></div><div><label>Periode</label><input value="Tahunan" disabled></div><div><label>Pembagian</label><input value="Gabungan" disabled></div><div><label>Cakupan</label><input value="Nasional" disabled></div><div class="full"><label>Catatan perubahan</label><textarea name="notes">'+esc(cfg?.notes||'')+'</textarea></div><div class="full"><button type="submit">Simpan Target '+year+'</button></div></form></div>':'<div class="card muted">Hanya Admin dan Direksi dapat mengubah target nasional.</div>');
  document.getElementById('targetYear').onchange=e=>{targetYear=Number(e.target.value);renderTargets(targetYear)};
  const f=document.getElementById('targetForm');
  if(f)f.onsubmit=async e=>{e.preventDefault();const btn=f.querySelector('button');btn.disabled=true;try{
   const v=Number(f.elements.amount.value);if(!Number.isFinite(v)||v<=0)throw Error('Target harus lebih besar dari nol.');
   const payload={target_amount:v,period_type:'annual',allocation_basis:'combined',scope:'national',distribution_method:'equal',status:'active',notes:f.elements.notes.value.trim()||null,updated_by:user.id};
   let saved;if(cfg){const x=await db.from('crm_target_settings').update(payload).eq('id',cfg.id).select('*').single();if(x.error)throw x.error;saved=x.data}else{const x=await db.from('crm_target_settings').insert({...payload,fiscal_year:year,created_by:user.id}).select('*').single();if(x.error)throw x.error;saved=x.data}
   const base=Math.floor(v/12*100)/100;const distribution=months.map((m,i)=>({setting_id:saved.id,month:i+1,target_amount:i===11?v-base*11:base,distribution_method:'equal',updated_by:user.id}));
   const x=await db.from('crm_target_monthly').upsert(distribution,{onConflict:'setting_id,month'});if(x.error)throw x.error;
   showMessage('Target '+year+' tersimpan. Target tahun lain dan transaksi aktual tidak diubah.');await renderTargets(year);
  }catch(err){showMessage('Gagal menyimpan target: '+(err.message||err))}finally{btn.disabled=false}};
 }catch(err){s.innerHTML='<div class="card">Gagal memuat target/realisasi: '+esc(err.message||err)+'</div>'}
}
const oldPage=window.page;window.page=function(p){const s=document.getElementById('targetsModule');if(s)s.style.display='none';if(p==='targets'){document.querySelectorAll('main.main > section').forEach(x=>x.style.display='none');document.getElementById('title').textContent='Target Penjualan Nasional';document.getElementById('sub').textContent='Target tahunan per tahun dan realisasi';renderTargets(targetYear);return}return oldPage(p)};
const oldDashboard=window.dashboard;if(typeof oldDashboard==='function')window.dashboard=async function(){await oldDashboard();try{const [t,a]=await Promise.all([db.from('crm_target_settings').select('target_amount').eq('fiscal_year',targetYear).eq('scope','national').maybeSingle(),getActuals(targetYear)]);if(t.error)throw t.error;const actual=a.reduce((x,y)=>x+y,0);let el=document.getElementById('nationalTargetCard');if(!el){el=document.createElement('div');el.id='nationalTargetCard';el.className='card';document.querySelector('#dashboard .metrics')?.appendChild(el)}el.innerHTML='<span class="muted">Target Nasional '+targetYear+'</span><div class="metric">'+money(t.data?.target_amount||0)+'</div><small class="muted">Realisasi: '+money(actual)+'</small>'}catch(e){showMessage('Target nasional belum termuat: '+e.message)}};
})();