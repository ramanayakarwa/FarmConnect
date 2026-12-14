import {useAuth} from "../context/AuthContext";
import {Switch,ActivityIndicator} from "react-native";
import uiI18n from '../i18n/index';
const uiText = key => uiI18n.t(key);
import React,{useState} from 'react';
import {View,Text,TextInput,TouchableOpacity,Share} from 'react-native';
import {Alert} from './appAlert';
import api from '../services/api';
export default function BookingExtras({booking}) {
 const [open,setOpen]=useState(false),[description,setDescription]=useState(''),[busy,setBusy]=useState(false),[complaints,setComplaints]=useState([]);
 const receipt=async()=>{if(busy)return;setBusy(true);try{const {data:r}=await api.get(`/bookings/${booking.id}/receipt`);await Share.share({message:`FarmConnect receipt ${r.receipt_number}\n${r.equipment}\nFarmer: ${r.farmer}\nProvider: ${r.provider}\nDates: ${r.start_date} to ${r.end_date}${r.start_time?' '+r.start_time+'–'+r.end_time+' IST':''}\nPaid: INR ${r.total_amount} via ${r.payment_method}\nReceived: ${r.paid_at}\n${r.note}`});}catch(e){Alert.alert('Receipt',e.response?.data?.message||e.message);}finally{setBusy(false);}};
 const {user}=useAuth();
 const provider=user?.role==='provider';
 const [share,setShare]=useState(false);
 const [drafts,setDrafts]=useState({});
 const [failed,setFailed]=useState(false);
 const url='/bookings/'+booking.id+'/complaints';

 async function show(section) {
   if (busy) return;
   setOpen(open===section?false:section);
   if (section==='new'||open===section) return;
   await load();
 }
 async function load(){
   setBusy(true);
   setFailed(false);
   setComplaints([]);
   try {
     const {data}=await api.get(url);
     setComplaints(data);
   } catch(e) {
     setFailed(true);
   } finally { setBusy(false); }
 }
 async function send(id){
   if (busy) return;
   setBusy(true);
   try {
     if (id) {
       await api.put(url+'/'+id+'/reply',{reply:drafts[id]});
       setDrafts(old=>({...old,[id]:''}));
     } else {
       await api.post(url,{description,share_with_provider:!provider && share});
       setShare(false);
       setDescription('');
       setOpen('mine');
     }
     await load();
   } catch(e) {
     Alert.alert(uiText(id?'fcResponse':'fcNew'),e.response?.data?.message||uiText('fcFail'));
   } finally {setBusy(false);}
 }

 const button=(label,action,disabled=false,active=false)=>(
   <TouchableOpacity accessibilityRole="button" disabled={busy||disabled}
     style={{padding:13,backgroundColor:active?'#245B32':'#EAF4EA',borderRadius:10,
       marginVertical:4,opacity:disabled?0.55:1}} onPress={action}>
     <Text style={{fontWeight:'600',color:active?'white':'#245B32'}}>{uiText(label)}</Text>
   </TouchableOpacity>
 );
 const input={minHeight:80,padding:12,borderWidth:1,borderColor:'#98B29E',borderRadius:8,
   backgroundColor:'#fff',color:'#183922',marginVertical:8,textAlignVertical:'top'};
 const items=complaints.filter(c=>open==='mine'?c.mine!==false:c.mine===false);
 return <View style={{marginTop:18}}>
   {booking.payment_status==='paid'&&button('screenSharePaymentReceipt',receipt)}
   {provider&&button('fcInbox',()=>show('inbox'),false,open==='inbox')}
   {button('fcMine',()=>show('mine'),false,open==='mine')}
   {button('fcNew',()=>show('new'),false,open==='new')}
   {busy&&<ActivityIndicator color="#245B32"/>}
   {open==='new'&&<View style={{paddingVertical:10}}>
     <TextInput value={description} onChangeText={setDescription} editable={!busy}
       placeholder={uiText('screenDescribeTheIssue102000Characters')} placeholderTextColor="#59665B"
       maxLength={2000} multiline style={input}/>
     {!provider&&<View style={{flexDirection:'row',alignItems:'center',gap:10}}>
       <Switch accessibilityLabel={uiText('fcShare')} value={share} disabled={busy} onValueChange={setShare}/>
       <Text style={{flex:1}}>{uiText('fcShare')}</Text>
     </View>}
     <Text style={{marginVertical:8}}>{uiText(share&&!provider?'fcShared':'fcPrivate')}</Text>
     {button('screenSubmitComplaint',()=>send(null),description.trim().length<10,true)}
   </View>}
   {(open==='mine'||open==='inbox')&&!busy&&<View style={{paddingVertical:10}}>
     {button('screenRefresh',load)}
     {failed?<Text>{uiText('fcFail')}</Text>:!items.length&&<Text>{uiText('fcNone')}</Text>}
     {items.map(c=><View key={c.id} style={{padding:14,backgroundColor:'#fff',marginTop:10,borderRadius:10,gap:8}}>
       <Text style={{fontWeight:'700'}}>#{c.id} · {uiText('fc'+c.status)}</Text>
       <Text>{uiText(c.shared?'fcShared':'fcPrivate')}</Text>
       <Text selectable>{c.description}</Text>
       {!!c.provider_reply&&<Text>{uiText('fcResponse')} — {c.provider_reply}</Text>}
       {!!c.resolution&&<Text>{uiText('fcResolution')} — {c.resolution}</Text>}
       {provider&&open==='inbox'&&!c.provider_reply&&c.status!=='resolved'&&<>
         <TextInput multiline maxLength={2000} value={drafts[c.id]||''}
           onChangeText={value=>setDrafts(old=>({...old,[c.id]:value}))}
           style={input} placeholder={uiText('fcResponse')} placeholderTextColor="#59665B"/>
         {button('fcSend',()=>send(c.id),!drafts[c.id]?.trim(),true)}
       </>}
     </View>)}
   </View>}
 </View>;
}
