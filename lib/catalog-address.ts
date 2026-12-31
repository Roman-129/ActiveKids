const city = 'Йошкар-Ола';
const organizationSuffix = ', адрес организации';

export function locality(address: string) {
  const prefix = address.split(',')[0].trim();
  return /^(?:с|п|д|г|пгт|пос)\.\s/u.test(prefix) ? prefix : city;
}

export function addressLabel(address: string) {
  if (!address.endsWith(organizationSuffix)) return address;
  return 'Место занятия уточняйте · Адрес организации — ' + address.slice(0, -organizationSuffix.length);
}

export function mapAddress(address: string) {
  const place = address.endsWith(organizationSuffix) ? address.slice(0, -organizationSuffix.length) : address;
  return place.startsWith(locality(place)) ? place : locality(place) + ', ' + place;
}
