import uiI18n from '../i18n/index';
const uiText = key => uiI18n.t(key);
import React,{useState,useRef} from 'react';
import {View,Text,TouchableOpacity,Modal,ActivityIndicator,Platform} from 'react-native';
import {Alert} from './appAlert';
import MapView,{Marker,PROVIDER_GOOGLE} from 'react-native-maps';
import {currentPosition,hasPoint} from '../services/locationService';
const button={padding:12,borderWidth:1,borderColor:'#2E7D32',borderRadius:10,marginVertical:5};
export default function LocationPicker({value,onChange,label='Select location'}) {
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[draft,setDraft]=useState(null);
 const map=useRef(null);
 const choose=()=>{setDraft(hasPoint(value)?{latitude:Number(value.latitude),longitude:Number(value.longitude)}:null);setOpen(true);};
 const gps=async()=>{if(busy)return;setBusy(true);try{const p=await currentPosition();setDraft(p);map.current?.animateToRegion({...p,latitudeDelta:0.015,longitudeDelta:0.015});}catch(e){Alert.alert('Location',e.message);}finally{setBusy(false);}};
 return <View>
  <TouchableOpacity style={button} onPress={choose}><Text style={{color:'#2E7D32'}}>{label}{hasPoint(value)?' ✓':''}</Text></TouchableOpacity>
  {hasPoint(value)&&<><Text>{Number(value.latitude).toFixed(5)}, {Number(value.longitude).toFixed(5)}</Text><TouchableOpacity onPress={()=>onChange(null)}><Text>{uiText("screenRemoveSavedPin")}</Text></TouchableOpacity></>}
  <Modal visible={open} onRequestClose={()=>setOpen(false)} animationType="slide">
   <View style={{flex:1,paddingTop:50,paddingBottom:25,backgroundColor:'#F5F5DC'}}>
    <Text style={{padding:16}}>{uiText("screenTapTheMapOrDragThePin")}</Text>
    <MapView provider={Platform.OS==='android'||process.env.EXPO_PUBLIC_GOOGLE_MAPS_IOS==='true'?PROVIDER_GOOGLE:undefined} ref={map} style={{flex:1}} initialRegion={{...(draft||{latitude:19.75,longitude:75.71}),latitudeDelta:draft?0.03:6,longitudeDelta:draft?0.03:6}} onPress={e=>setDraft(e.nativeEvent.coordinate)}>
     {draft&&<Marker coordinate={draft} draggable onDragEnd={e=>setDraft(e.nativeEvent.coordinate)}/>}
    </MapView>
    <View style={{paddingHorizontal:16}}>
     <TouchableOpacity style={button} onPress={gps} disabled={busy}>{busy?<ActivityIndicator/>:<Text>{uiText("screenUseMyCurrentGpsLocation")}</Text>}</TouchableOpacity>
     <TouchableOpacity style={button} disabled={!draft||busy} onPress={()=>{onChange(draft);setOpen(false);}}><Text>{draft?'Confirm this pin':'Tap the map to choose a pin'}</Text></TouchableOpacity>
     <TouchableOpacity style={button} onPress={()=>setOpen(false)}><Text>{uiText("screenCancel")}</Text></TouchableOpacity>
    </View>
   </View>
  </Modal>
 </View>;
}
