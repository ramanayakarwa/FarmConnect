import React, { useEffect, useState } from 'react';
import {ScrollView,Button,Text} from 'react-native';
import {useTranslation} from 'react-i18next';
import api from '../services/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import PrivacyNotice,{privacyVersion} from '../components/PrivacyNotice';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useAuth } from '../context/AuthContext';
import { LoadingSpinner } from '../components/LoadingSpinner';

import LoginScreen from '../screens/auth/LoginScreen';
import AdminScreen from '../screens/shared/AdminScreen';
import ResetPasswordScreen from '../screens/auth/ResetPasswordScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';

import EquipmentDetailScreen from '../screens/farmer/EquipmentDetailScreen';
import BookingScreen from '../screens/farmer/BookingScreen';
import BookingConfirmationScreen from '../screens/farmer/BookingConfirmationScreen';

import AddEquipmentScreen from '../screens/provider/AddEquipmentScreen';

import FarmerTabNavigator from './FarmerTabNavigator';
import ProviderTabNavigator from './ProviderTabNavigator';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  const {t, i18n}=useTranslation();
  const [accepted,setAccepted]=useState(null);
  const [error,setError]=useState('');
  const { isLoading, user, isAuthenticated, logout } = useAuth();

  const [languageReady, setLanguageReady] = useState(false);

  useEffect(() => {
    let active = true;
    const key = 'farmconnect-language';
    const saveLanguage = code => {
      AsyncStorage.setItem(key, code).catch(() => {});
    };
    async function restoreLanguage() {
      try {
        const saved = await AsyncStorage.getItem(key);
        if (active && ['en', 'hi', 'mr'].includes(saved) && saved !== i18n.language) {
          await i18n.changeLanguage(saved);
        }
      } catch {
        // Keep the default language if device storage is unavailable.
      }
      if (active) {
        i18n.on('languageChanged', saveLanguage);
        setLanguageReady(true);
      }
    }
    restoreLanguage();
    return () => {
      active = false;
      i18n.off('languageChanged', saveLanguage);
    };
  }, [i18n]);

  if (isLoading || !languageReady) {
    return (
      <LoadingSpinner />
    );
  }

  if(isAuthenticated && user.privacy_version!==privacyVersion && accepted!==user.id){
    return <ScrollView contentContainerStyle={{padding:26,paddingTop:70}}><PrivacyNotice/>
      <Button title={t('agreePrivacy')} onPress={async()=>{try{await api.post('/privacy',{version:privacyVersion});await AsyncStorage.setItem('user',JSON.stringify({...user,privacy_version:privacyVersion}));setAccepted(user.id);}catch(e){setError(e.message);}}}/>
      <Button title={t('logout')} onPress={logout}/><Text>{error}</Text></ScrollView>;
  }
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
        }}
      >

        {!isAuthenticated ? (

          /* LOGIN / REGISTER */

          <>
            <Stack.Screen
              name="Login"
              component={LoginScreen}
            />

            <Stack.Screen
              name="Register"
              component={RegisterScreen}
            />
            <Stack.Screen name="ResetPassword" component={ResetPasswordScreen}/>
          </>

        ) : user?.role === 'farmer' ? (

          /* FARMER */

          <>
            <Stack.Screen
              name="FarmerTabs"
              component={FarmerTabNavigator}
            />

            <Stack.Screen
              name="EquipmentDetail"
              component={EquipmentDetailScreen}
            />

            <Stack.Screen
              name="Booking"
              component={BookingScreen}
            />

            <Stack.Screen
              name="BookingConfirmation"
              component={BookingConfirmationScreen}
            />
          </>

        ) : (

          /* PROVIDER */

          <>
            <Stack.Screen
              name="ProviderTabs"
              component={ProviderTabNavigator}
            />

            <Stack.Screen
              name="AddEquipment"
              component={AddEquipmentScreen}
            />
          </>

        )}
        {isAuthenticated&&user?.is_admin&&<Stack.Screen name="Admin" component={AdminScreen}/>}

      </Stack.Navigator>
    </NavigationContainer>
  );
}