import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Platform} from 'react-native';
const native=Platform.OS!=='web';
export const tokenStore={
  async read(){
    if(!native)return AsyncStorage.getItem('token');
    const current=await SecureStore.getItemAsync('farmconnect-token');
    if(current)return current;
    const old=await AsyncStorage.getItem('token');
    if(old)await this.write(old);
    return old;
  },
  async write(token){
    if(!native)return AsyncStorage.setItem('token',token);
    await SecureStore.setItemAsync('farmconnect-token',token);
    await AsyncStorage.removeItem('token');
  },
  async clear(){
    if(native)await SecureStore.deleteItemAsync('farmconnect-token');
    await AsyncStorage.removeItem('token');
  }
};
