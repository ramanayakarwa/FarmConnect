import React from 'react';
import {Modal,View,Text,TouchableOpacity,Platform} from 'react-native';
import MapView,{Marker,Callout,PROVIDER_GOOGLE} from 'react-native-maps';
import {hasPoint} from '../services/locationService';
export default function EquipmentMap({visible,onClose,equipment,onSelect,center}) {
 const points=equipment.filter(hasPoint);
 const origin=hasPoint(center)?center:points[0];
 return <Modal visible={visible} onRequestClose={onClose} animationType="slide"><View style={{flex:1,paddingTop:50,paddingBottom:25}}><TouchableOpacity onPress={onClose} style={{padding:16}}><Text>Back to list</Text></TouchableOpacity><Text style={{padding:12}}>Tap a marker, then its label for details. {equipment.length-points.length} listings have no saved map pin.</Text>
 <MapView provider={Platform.OS==='android'||process.env.EXPO_PUBLIC_GOOGLE_MAPS_IOS==='true'?PROVIDER_GOOGLE:undefined} style={{flex:1}} initialRegion={{latitude:Number(origin?.latitude??19.75),longitude:Number(origin?.longitude??75.71),latitudeDelta:origin?0.5:8,longitudeDelta:origin?0.5:8}}>
 {points.map(e=><Marker key={e.id} coordinate={{latitude:Number(e.latitude),longitude:Number(e.longitude)}}><Callout onPress={()=>{onClose();onSelect(e);}}><View style={{padding:8,maxWidth:240}}><Text>{e.name}</Text><Text>INR {e.price} / {e.pricing_type==='per_acre'?'acre':'day'}</Text><Text>View details →</Text></View></Callout></Marker>)}
 </MapView></View></Modal>;
}
