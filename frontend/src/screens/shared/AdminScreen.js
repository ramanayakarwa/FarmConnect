import uiI18n from '../../i18n/index';
const uiText = key => uiI18n.t(key);
import React,{useState,useCallback} from 'react';
import {ScrollView,View,Text,TextInput,TouchableOpacity} from 'react-native';
import {Alert} from '../../components/appAlert';
import {useFocusEffect} from '@react-navigation/native';
import api from '../../services/api';
function Complaint({item,onSave,busy}) {
 const [resolution,setResolution]=useState(item.resolution||'');
 return <View style={{padding:15,borderWidth:1,borderColor:'#ccc',marginVertical:8}}><Text>#{item.id} {uiText("screenBooking145")} {item.booking_id} · {item.status}</Text><Text>{item.description}</Text><Text>{uiText(item.shared?"fcShared":"fcPrivate")}</Text>{!!item.provider_reply&&<Text>{uiText("fcResponse")} — {item.provider_reply}</Text>}<TextInput value={resolution} onChangeText={setResolution} placeholder={uiText("screenResolutionReviewNote")} multiline style={{padding:10}}/>{['reviewing','resolved'].map(status=><TouchableOpacity key={status} disabled={busy} onPress={()=>onSave(`/admin/complaints/${item.id}`,{status,resolution})}><Text style={{padding:10,color:'#2E7D32'}}>{uiText("screenMark")} {status}</Text></TouchableOpacity>)}</View>;
}
export default function AdminScreen({navigation}) {
 const [data,setData]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const load=useCallback(async()=>{try{setData((await api.get('/admin')).data);setError('');}catch(e){setError(e.response?.data?.message||'Cannot load dashboard.');}},[]);
 useFocusEffect(useCallback(()=>{load();},[load]));
 const save=async(path,body)=>{if(busy)return;setBusy(true);try{await api.put(path,body);await load();}catch(e){Alert.alert('Admin',e.response?.data?.message||'Update failed.');}finally{setBusy(false);}};
 return <ScrollView contentContainerStyle={{padding:20,paddingTop:60}}><TouchableOpacity onPress={()=>navigation.goBack()}><Text>{uiText("screenBack")}</Text></TouchableOpacity><Text style={{fontSize:24,fontWeight:'bold'}}>{uiText("screenAdministration")}</Text>{!!error&&<Text>{error}</Text>}<TouchableOpacity onPress={load}><Text>{uiText("screenRefresh")}</Text></TouchableOpacity>{data&&<><Text>{Object.entries(data.counts).map(([k,v])=>`${k}: ${v}`).join(' · ')}</Text><Text style={{marginTop:20,fontSize:20}}>{uiText("screenProviderVerification")}</Text><Text>{uiText("screenVerifyOnlyAfterYourTeamHasReviewed")}</Text>{data.providers.map(p=><View key={p.id} style={{paddingVertical:12}}><Text>{p.name} · {p.email}</Text><TouchableOpacity disabled={busy} onPress={()=>Alert.alert('Provider verification','Confirm you reviewed this provider.',[{text:'Cancel'},{text:'Confirm',onPress:()=>save(`/admin/providers/${p.id}`,{verified:!p.provider_verified})}])}><Text style={{color:'#2E7D32'}}>{p.provider_verified?'Remove verification':'Mark verified'}</Text></TouchableOpacity></View>)}<Text style={{fontSize:20}}>{uiText("screenComplaintsLatest100")}</Text>{data.complaints.map(c=><Complaint key={c.id} item={c} onSave={save} busy={busy}/>)}</>}</ScrollView>;
}
