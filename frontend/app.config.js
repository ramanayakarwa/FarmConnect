module.exports=({config})=>({
 ...config,
 version:'1.2.0',
 android:{...config.android,...(process.env.GOOGLE_SERVICES_JSON?{googleServicesFile:process.env.GOOGLE_SERVICES_JSON}:{})},
 plugins:[...(config.plugins||[]),
  ...(process.env.FARMCONNECT_DISABLE_R8 === '1' ? ['./plugins/withPreviewStartupCheck'] : []),
  'expo-notifications','expo-secure-store',['expo-image-picker',{photosPermission:'Choose a photo of your equipment.',microphonePermission:false,cameraPermission:false}],
  ['expo-location',{locationWhenInUsePermission:'Allow FarmConnect to find equipment nearby or select your farm location.',isAndroidBackgroundLocationEnabled:false,isIosBackgroundLocationEnabled:false}],
  ['react-native-maps',{
   ...(process.env.GOOGLE_MAPS_ANDROID_API_KEY?{androidGoogleMapsApiKey:process.env.GOOGLE_MAPS_ANDROID_API_KEY}:{}),
   ...(process.env.GOOGLE_MAPS_IOS_API_KEY?{iosGoogleMapsApiKey:process.env.GOOGLE_MAPS_IOS_API_KEY}:{})
  }]
 ]
});
