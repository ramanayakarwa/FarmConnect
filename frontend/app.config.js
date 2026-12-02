module.exports=({config})=>({
 ...config,
 version:'1.1.0',
 plugins:[...(config.plugins||[]),
  ['expo-location',{locationWhenInUsePermission:'Allow FarmConnect to find equipment nearby or select your farm location.',isAndroidBackgroundLocationEnabled:false,isIosBackgroundLocationEnabled:false}],
  ['react-native-maps',{
   ...(process.env.GOOGLE_MAPS_ANDROID_API_KEY?{androidGoogleMapsApiKey:process.env.GOOGLE_MAPS_ANDROID_API_KEY}:{}),
   ...(process.env.GOOGLE_MAPS_IOS_API_KEY?{iosGoogleMapsApiKey:process.env.GOOGLE_MAPS_IOS_API_KEY}:{})
  }]
 ]
});
