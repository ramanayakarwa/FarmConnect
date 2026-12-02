import * as Location from 'expo-location';
import { Linking } from 'react-native';
export async function currentPosition() {
 if (!(await Location.hasServicesEnabledAsync())) throw new Error('Turn on GPS, or enter your location manually.');
 const permission=await Location.requestForegroundPermissionsAsync();
 if(permission.status!=='granted') throw new Error('Location permission denied. You can still enter your address and select a map pin.');
 let timer;
 try {
  const position=await Promise.race([
   Location.getCurrentPositionAsync({accuracy:Location.Accuracy.High}),
   new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('GPS timed out. Try outdoors or select a pin manually.')),20000);})
  ]);
  return {latitude:position.coords.latitude,longitude:position.coords.longitude};
 } finally {clearTimeout(timer);}
}
export function hasPoint(p) {
 return p?.latitude!=null && p?.longitude!=null && Number.isFinite(Number(p.latitude)) && Number.isFinite(Number(p.longitude));
}
export async function directions(point,address) {
 const destination=hasPoint(point)?`${point.latitude},${point.longitude}`:String(address||'').trim();
 if(!destination) throw new Error('No location has been supplied.');
 await Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`);
}
