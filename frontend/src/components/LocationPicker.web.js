import uiI18n from '../i18n/index';
const uiText = key => uiI18n.t(key);
import React,{useState} from 'react';
import {View,Text,TextInput,Button} from 'react-native';
import {Alert} from './appAlert';
import {currentPosition} from '../services/locationService';
export default function LocationPicker({value,onChange,label}) {
 const [lat,setLat]=useState(String(value?.latitude??'')),[lng,setLng]=useState(String(value?.longitude??''));
 return <View><Text>{label} {uiText("screenCoordinates")}</Text><TextInput value={lat} onChangeText={setLat} placeholder={uiText("screenLatitude")}/><TextInput value={lng} onChangeText={setLng} placeholder={uiText("screenLongitude")}/>
 <Button title={uiText("screenSaveCoordinates")} onPress={()=>{const a=Number(lat),b=Number(lng);if(!lat.trim()||!lng.trim()||!Number.isFinite(a)||!Number.isFinite(b)||Math.abs(a)>90||Math.abs(b)>180)return Alert.alert('Invalid coordinates');onChange({latitude:a,longitude:b});}}/>
 <Button title={uiText("screenUseMyLocation")} onPress={async()=>{try{const p=await currentPosition();setLat(String(p.latitude));setLng(String(p.longitude));onChange(p);}catch(e){Alert.alert('Location',e.message);}}}/><Button title={uiText("screenRemovePin")} onPress={()=>{setLat('');setLng('');onChange(null);}}/></View>;
}
