function coordinates(latitude, longitude) {
  const absent = value => value === null || value === undefined || value === '';
  if (absent(latitude) && absent(longitude)) return { latitude: null, longitude: null };
  if (absent(latitude) || absent(longitude)) throw Object.assign(new Error('Supply both latitude and longitude.'), {status:400});
  const lat=Number(latitude), lng=Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat)>90 || Math.abs(lng)>180)
    throw Object.assign(new Error('Invalid map coordinates.'), {status:400});
  return {latitude:lat,longitude:lng};
}
module.exports={coordinates};
