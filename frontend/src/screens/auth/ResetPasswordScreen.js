import React,{useState} from 'react';
import {ScrollView,Text,TextInput,TouchableOpacity,Alert} from 'react-native';
import api from '../../services/api';
export default function ResetPasswordScreen({navigation}) {
 const [email,setEmail]=useState(''),[token,setToken]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false);
 const run=async(reset)=>{if(busy)return;setBusy(true);try{const r=await api.post(reset?'/auth/reset-password':'/auth/forgot-password',reset?{email:email.trim().toLowerCase(),token:token.trim(),password}:{email:email.trim().toLowerCase()});Alert.alert('Password recovery',r.message);if(reset)navigation.goBack();}catch(e){Alert.alert('Password recovery',e.response?.data?.message||'Unable to connect. Try again.');}finally{setBusy(false);}};
 const input={padding:15,borderWidth:1,borderColor:'#aaa',borderRadius:10,marginVertical:10};
 const button={padding:16,backgroundColor:'#2E7D32',borderRadius:10,marginVertical:10};
 return <ScrollView contentContainerStyle={{padding:24,paddingTop:70}} keyboardShouldPersistTaps="handled"><Text style={{fontSize:25,fontWeight:'bold'}}>Reset password</Text>
 <TextInput style={input} value={email} onChangeText={setEmail} placeholder="Account email" keyboardType="email-address" autoCapitalize="none"/>
 <TouchableOpacity style={button} disabled={busy} onPress={()=>run(false)}><Text style={{color:'white'}}>Send reset code</Text></TouchableOpacity>
 <Text>Paste the code from your email. Codes expire after 15 minutes.</Text>
 <TextInput style={input} value={token} onChangeText={setToken} placeholder="Reset code" autoCapitalize="none" autoCorrect={false}/>
 <TextInput style={input} value={password} onChangeText={setPassword} placeholder="New password (at least 8 characters)" secureTextEntry/>
 <TouchableOpacity style={button} disabled={busy} onPress={()=>run(true)}><Text style={{color:'white'}}>{busy?'Please wait…':'Save new password'}</Text></TouchableOpacity>
 <TouchableOpacity onPress={()=>navigation.goBack()}><Text>Back to login</Text></TouchableOpacity></ScrollView>;
}
