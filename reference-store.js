/* BEN AI CRM unified reference CRUD adapter
 * Generic legacy module records are stored in crm_reference_records.
 * Core transaction modules continue using normalized crm_* tables.
 */
(function(){
 'use strict';
 const TABLE='crm_reference_records';
 const allowed=new Set(['M_Gudang','M_Armada','M_Driver','D_Hub','D_Kode','D_Fasilitas','A_Set','R_Laporan','T_Target','A_Log']);
 const cleanKey=v=>String(v??'').trim().slice(0,180);
 const api={
  async list(moduleKey){
   if(!allowed.has(moduleKey))throw new Error('Module tidak didukung adapter.');
   const {data,error}=await window.db.from(TABLE).select('id,module_key,record_key,payload,created_by,updated_by,created_at,updated_at').eq('module_key',moduleKey).order('updated_at',{ascending:false});
   if(error)throw error;return data||[];
  },
  async get(moduleKey,id){
   const {data,error}=await window.db.from(TABLE).select('*').eq('id',id).eq('module_key',moduleKey).single();
   if(error)throw error;return data;
  },
  async create(moduleKey,recordKey,payload){
   if(!allowed.has(moduleKey))throw new Error('Module tidak didukung adapter.');
   const key=cleanKey(recordKey);if(!key)throw new Error('Kode/nama data wajib diisi.');
   const {data,error}=await window.db.from(TABLE).insert({module_key:moduleKey,record_key:key,payload:payload||{},created_by:window.user.id,updated_by:window.user.id}).select('*').single();
   if(error)throw error;return data;
  },
  async update(id,moduleKey,recordKey,payload){
   const key=cleanKey(recordKey);if(!key)throw new Error('Kode/nama data wajib diisi.');
   const {data,error}=await window.db.from(TABLE).update({record_key:key,payload:payload||{},updated_by:window.user.id,updated_at:new Date().toISOString()}).eq('id',id).eq('module_key',moduleKey).select('*').single();
   if(error)throw error;return data;
  },
  async remove(id,moduleKey){
   const {error}=await window.db.from(TABLE).delete().eq('id',id).eq('module_key',moduleKey);if(error)throw error;return true;
  }
 };
 window.BENAIStore=api;
})();