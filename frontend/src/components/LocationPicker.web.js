import React,{useState} from 'react';
import {View,Text,TextInput,Button,Alert} from 'react-native';
import {currentPosition} from '../services/locationService';
export default function LocationPicker({value,onChange,label}) {
 const [lat,setLat]=useState(String(value?.latitude??'')),[lng,setLng]=useState(String(value?.longitude??''));
 return <View><Text>{label} (coordinates)</Text><TextInput value={lat} onChangeText={setLat} placeholder="Latitude"/><TextInput value={lng} onChangeText={setLng} placeholder="Longitude"/>
 <Button title="Save coordinates" onPress={()=>{const a=Number(lat),b=Number(lng);if(!lat.trim()||!lng.trim()||!Number.isFinite(a)||!Number.isFinite(b)||Math.abs(a)>90||Math.abs(b)>180)return Alert.alert('Invalid coordinates');onChange({latitude:a,longitude:b});}}/>
 <Button title="Use my location" onPress={async()=>{try{const p=await currentPosition();setLat(String(p.latitude));setLng(String(p.longitude));onChange(p);}catch(e){Alert.alert('Location',e.message);}}}/><Button title="Remove pin" onPress={()=>{setLat('');setLng('');onChange(null);}}/></View>;
}
