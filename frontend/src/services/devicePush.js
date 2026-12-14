import {Platform} from 'react-native';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from './api';

export async function disablePush(){
  const token=await AsyncStorage.getItem('farmconnect-push');
  if(!token)return;
  await api.put('/push/device',{token,enabled:false});
  await AsyncStorage.removeItem('farmconnect-push');
}
export async function enablePush(){
  if(Platform.OS==='web'||Constants.executionEnvironment==='storeClient')throw new Error('Open the installed FarmConnect Android or iOS build.');
  const notifications=await import('expo-notifications');
  if(Platform.OS==='android')await notifications.setNotificationChannelAsync('bookings',{name:'Bookings',importance:notifications.AndroidImportance.DEFAULT});
  const permission=await notifications.requestPermissionsAsync();
  if(permission.status!=='granted')throw new Error('Allow notifications in your phone settings to receive updates.');
  const {data:token}=await notifications.getExpoPushTokenAsync({projectId:Constants.easConfig?.projectId||Constants.expoConfig?.extra?.eas?.projectId});
  await api.put('/push/device',{token,enabled:true});
  await AsyncStorage.setItem('farmconnect-push',token);
}
