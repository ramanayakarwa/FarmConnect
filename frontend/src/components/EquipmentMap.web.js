import uiI18n from '../i18n/index';
const uiText = key => uiI18n.t(key);
import React from 'react';
import {Modal,View,Text,TouchableOpacity} from 'react-native';
import {directions} from '../services/locationService';
export default function EquipmentMap({visible,onClose,equipment}){return <Modal visible={visible} onRequestClose={onClose}><View style={{padding:30}}><TouchableOpacity onPress={onClose}><Text>{uiText("screenBack")}</Text></TouchableOpacity><Text>{uiText("screenOpenAListingInGoogleMaps")}</Text>{equipment.map(e=><TouchableOpacity key={e.id} onPress={()=>directions(e,e.location)}><Text style={{padding:12}}>{e.name}</Text></TouchableOpacity>)}</View></Modal>;}
