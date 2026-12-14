import React from 'react';
import {Text,View} from 'react-native';
import {useTranslation} from 'react-i18next';

export const privacyVersion='2026-12-v1';
export default function PrivacyNotice(){
  const {t}=useTranslation();
  return <View style={{padding:14,backgroundColor:'#edf5ed',borderRadius:12}}>
    <Text style={{fontWeight:'bold',fontSize:18}}>{t('privacyTitle')}</Text>
    <Text style={{marginTop:6,lineHeight:22}}>{t('privacyText')}</Text>
  </View>;
}
