import uiI18n from '../i18n/index';
const uiText = key => uiI18n.t(key);
import React,{useState} from 'react';
import {View,Text,TextInput,TouchableOpacity,Share} from 'react-native';
import {Alert} from './appAlert';
import api from '../services/api';
export default function BookingExtras({booking}) {
 const [open,setOpen]=useState(false),[description,setDescription]=useState(''),[busy,setBusy]=useState(false),[complaints,setComplaints]=useState([]);
 const receipt=async()=>{if(busy)return;setBusy(true);try{const {data:r}=await api.get(`/bookings/${booking.id}/receipt`);await Share.share({message:`FarmConnect receipt ${r.receipt_number}\n${r.equipment}\nFarmer: ${r.farmer}\nProvider: ${r.provider}\nDates: ${r.start_date} to ${r.end_date}${r.start_time?' '+r.start_time+'–'+r.end_time+' IST':''}\nPaid: INR ${r.total_amount} via ${r.payment_method}\nReceived: ${r.paid_at}\n${r.note}`});}catch(e){Alert.alert('Receipt',e.response?.data?.message||e.message);}finally{setBusy(false);}};
 const load=async()=>{try{const r=await api.get(`/bookings/${booking.id}/complaints`);setComplaints(r.data);}catch(e){Alert.alert('Complaints',e.response?.data?.message||'Unable to load.');}};
 const submit=async()=>{if(busy)return;setBusy(true);try{const r=await api.post(`/bookings/${booking.id}/complaints`,{description});Alert.alert('Complaint recorded',`Reference #${r.data.id}. Status: open.`);setDescription('');await load();}catch(e){Alert.alert('Complaint',e.response?.data?.message||'Unable to save.');}finally{setBusy(false);}};
 return <View style={{marginTop:18}}>
 {booking.payment_status==='paid'&&<TouchableOpacity disabled={busy} onPress={receipt} style={{paddingVertical:12}}><Text style={{color:'#2E7D32'}}>{uiText("screenSharePaymentReceipt")}</Text></TouchableOpacity>}
 <TouchableOpacity onPress={()=>{setOpen(!open);if(!open)load();}}><Text style={{color:'#2E7D32'}}>{uiText("screenReportAProblemViewMyComplaints")}</Text></TouchableOpacity>
 {open&&<View><TextInput value={description} onChangeText={setDescription} placeholder={uiText("screenDescribeTheIssue102000Characters")} maxLength={2000} multiline style={{padding:12,borderWidth:1,borderColor:'#aaa',marginTop:10}}/><TouchableOpacity disabled={busy} onPress={submit} style={{padding:12}}><Text>{busy?'Saving…':uiText("screenSubmitComplaint")}</Text></TouchableOpacity>{complaints.map(c=><Text key={c.id}>#{c.id}: {c.status} — {c.description}{c.resolution?` — ${c.resolution}`:''}</Text>)}</View>}
 </View>;
}
