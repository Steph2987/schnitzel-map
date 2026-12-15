import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Svg, {
  Circle,
  G,
  Line,
  Path,
  Polyline,
  Text as SvgText,
} from 'react-native-svg';
import * as Location from 'expo-location';
import { createClient } from '@supabase/supabase-js';

// --- 1. SUPABASE CLIENT ---
const SUPABASE_URL = 'https://mvxjwgraqkcljkykduoj.supabase.co';
const SUPABASE_KEY = 'sb_publishable_yhRdZm3qeD7HAktwYQSWnQ_i2zX_Xwa';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
});

const MAP_IMAGE_SOURCE = require('./assets/Sydney-rail-map.jpg');
const WELCOME_IMAGE_SOURCE = require('./assets/welcome-splash.jpg');

const CANVAS_W = 2560;
const CANVAS_H = 2400;
const MAP_OFFSET_X = 880;
const MAP_W = 1600;
const MAP_H = 2400;
const MIN_SCALE = 0.25;
const MAX_SCALE = 4.0;
const INITIAL_SCALE = 0.45;
const INITIAL_TX = -260;
const INITIAL_TY = -180;

const APP_FONT_FAMILY =
  'System, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

// --- 2. OFFICIAL SYDNEY TRAINS / METRO / INTERCITY LINE COLOURS ---
const LINE_META = [
  { code: 'T1', name: 'North Shore & Western', color: '#F99D1C' },
  { code: 'T2', name: 'Leppington & Inner West', color: '#0098CD' },
  { code: 'T3', name: 'Liverpool & Inner West', color: '#F37021' },
  { code: 'T4', name: 'Eastern Suburbs & Illawarra', color: '#005AA3' },
  { code: 'T5', name: 'Cumberland Line', color: '#C4258F' },
  { code: 'T6', name: 'Lidcombe & Bankstown', color: '#7D3F21' },
  { code: 'T7', name: 'Olympic Park Line', color: '#6F818E' },
  { code: 'T8', name: 'Airport & South Line', color: '#00954C' },
  { code: 'T9', name: 'Northern Line', color: '#D11F2F' },
  { code: 'M1', name: 'Metro North West & Bankstown', color: '#168388' },
  { code: 'BMT', name: 'Blue Mountains Line', color: '#F99D1C' },
  { code: 'WSA', name: 'Western Sydney Airport', color: '#00828F' },
];

const LINE_BY_CODE = LINE_META.reduce((acc, line) => {
  acc[line.code] = line;
  return acc;
}, {});

// --- 3. ACCESSIBLE CALIBRATED STATIONS ---
const RAW_STATIONS = [
  // Blue Mountains Line extending west from Emu Plains (1030, 848) at y = 848 with tighter spacing for -45° labels
  { id: 'lithgow', name: 'Lithgow', lines: ['BMT'], x: 350, y: 848, isInterchange: true, labelAngle: -45, labelDx: 4, labelDy: -10 },
  { id: 'blackheath', name: 'Blackheath', lines: ['BMT'], x: 405, y: 848, labelAngle: -45, labelDx: 4, labelDy: -10 },
  { id: 'medlow-bath', name: 'Medlow Bath', lines: ['BMT'], x: 460, y: 848, labelAngle: -45, labelDx: 4, labelDy: -10 },
  { id: 'katoomba', name: 'Katoomba', lines: ['BMT'], x: 515, y: 848, isInterchange: true, labelAngle: -45, labelDx: 4, labelDy: -10 },
  { id: 'leura', name: 'Leura', lines: ['BMT'], x: 570, y: 848, labelAngle: -45, labelDx: 4, labelDy: -10 },
  { id: 'wentworth-falls', name: 'Wentworth Falls', lines: ['BMT'], x: 625, y: 848, labelAngle: -45, labelDx: 4, labelDy: -10 },
  { id: 'hazelbrook', name: 'Hazelbrook', lines: ['BMT'], x: 680, y: 848, labelAngle: -45, labelDx: 4, labelDy: -10 },
  { id: 'faulconbridge', name: 'Faulconbridge', lines: ['BMT'], x: 735, y: 848, labelAngle: -45, labelDx: 4, labelDy: -10 },
  { id: 'springwood', name: 'Springwood', lines: ['BMT'], x: 790, y: 848, isInterchange: true, labelAngle: -45, labelDx: 4, labelDy: -10 },
  { id: 'blaxland', name: 'Blaxland', lines: ['BMT'], x: 845, y: 848, labelAngle: -45, labelDx: 4, labelDy: -10 },
  { id: 'glenbrook', name: 'Glenbrook', lines: ['BMT'], x: 900, y: 848, labelAngle: -45, labelDx: 4, labelDy: -10 },
  { id: 'lapstone', name: 'Lapstone', lines: ['BMT'], x: 960, y: 848, labelAngle: -45, labelDx: 4, labelDy: -10 },

  // Western Corridor
  { id: 'emu-plains', name: 'Emu Plains', lines: ['T1', 'BMT'], x: 1030, y: 848, isInterchange: true, labelDy: -16 },
  { id: 'penrith', name: 'Penrith', lines: ['T1', 'BMT'], x: 1065, y: 849, isInterchange: true, labelDy: -16 },
  { id: 'kingswood', name: 'Kingswood', lines: ['T1'], x: 1098, y: 849, labelDy: -16 },
  { id: 'werrington', name: 'Werrington', lines: ['T1'], x: 1132, y: 849, labelDy: -16 },
  { id: 'st-marys', name: 'St Marys', lines: ['T1', 'WSA'], x: 1167, y: 849, isInterchange: true, labelDy: -16 },
  { id: 'mount-druitt', name: 'Mount Druitt', lines: ['T1'], x: 1233, y: 849, labelDx: -10, labelDy: 20 },
  { id: 'rooty-hill', name: 'Rooty Hill', lines: ['T1'], x: 1273, y: 849, labelDx: -10, labelDy: 20 },
  { id: 'doonside', name: 'Doonside', lines: ['T1'], x: 1300, y: 849, labelDx: -10, labelDy: 20 },
  { id: 'blacktown', name: 'Blacktown', lines: ['T1', 'T5'], x: 1348, y: 853, isInterchange: true, labelDx: 14, labelDy: 4 },

  // Richmond Branch
  { id: 'richmond', name: 'Richmond', lines: ['T1', 'T5'], x: 959, y: 617, isInterchange: true, labelDy: -16 },
  { id: 'east-richmond', name: 'East Richmond', lines: ['T1', 'T5'], x: 1007, y: 617, labelDy: -16 },
  { id: 'clarendon', name: 'Clarendon', lines: ['T1', 'T5'], x: 1054, y: 617, labelDy: -16 },
  { id: 'windsor', name: 'Windsor', lines: ['T1', 'T5'], x: 1099, y: 617, labelDy: -16 },
  { id: 'mulgrave', name: 'Mulgrave', lines: ['T1', 'T5'], x: 1141, y: 636, labelDy: -16 },
  { id: 'vineyard', name: 'Vineyard', lines: ['T1', 'T5'], x: 1184, y: 674, labelDy: -16 },
  { id: 'riverstone', name: 'Riverstone', lines: ['T1', 'T5'], x: 1218, y: 706, labelDy: -16 },
  { id: 'schofields', name: 'Schofields', lines: ['T1', 'T5'], x: 1253, y: 746, labelDy: -16 },
  { id: 'quakers-hill', name: 'Quakers Hill', lines: ['T1', 'T5'], x: 1282, y: 780, labelDy: -16 },
  { id: 'marayong', name: 'Marayong', lines: ['T1', 'T5'], x: 1315, y: 813, labelDy: -16 },

  // Western Sydney Airport Line
  { id: 'orchard-hills', name: 'Orchard Hills', lines: ['WSA'], x: 1148, y: 971, labelDx: 14, labelDy: 4 },
  { id: 'luddenham', name: 'Luddenham', lines: ['WSA'], x: 1148, y: 1070, labelDx: 14, labelDy: 4 },
  { id: 'business-park', name: 'Business Park', lines: ['WSA'], x: 1148, y: 1167, labelDx: 14, labelDy: 4 },
  { id: 'western-sydney-airport', name: 'Western Sydney Airport', lines: ['WSA'], x: 1148, y: 1261, isInterchange: true, labelDx: 14, labelDy: 4 },
  { id: 'bradfield', name: 'Bradfield', lines: ['WSA'], x: 1148, y: 1356, labelDx: 14, labelDy: 4 },

  // Blacktown -> Parramatta -> Granville -> Lidcombe -> Strathfield -> Inner West (Accessible Stops)
  { id: 'seven-hills', name: 'Seven Hills', lines: ['T1', 'T5'], x: 1371, y: 876, labelDx: 12, labelDy: -6 },
  { id: 'toongabbie', name: 'Toongabbie', lines: ['T1'], x: 1396, y: 902, labelDx: 12, labelDy: -6 },
  { id: 'pendle-hill', name: 'Pendle Hill', lines: ['T1'], x: 1419, y: 925, labelDx: 12, labelDy: -6 },
  { id: 'wentworthville', name: 'Wentworthville', lines: ['T1'], x: 1441, y: 952, labelDx: 12, labelDy: -6 },
  { id: 'westmead', name: 'Westmead', lines: ['T1', 'T2', 'T5'], x: 1472, y: 981, labelDx: 12, labelDy: -6 },
  { id: 'parramatta', name: 'Parramatta', lines: ['T1', 'T2', 'T5'], x: 1495, y: 1011, isInterchange: true, labelDy: -16 },
  { id: 'harris-park', name: 'Harris Park', lines: ['T1', 'T2', 'T5'], x: 1516, y: 1035, labelDy: 20 },
  { id: 'granville', name: 'Granville', lines: ['T1', 'T2'], x: 1564, y: 1084, isInterchange: true, labelDy: -16 },
  { id: 'clyde', name: 'Clyde', lines: ['T1', 'T2'], x: 1600, y: 1083, labelDy: 20 },
  { id: 'auburn', name: 'Auburn', lines: ['T1', 'T2'], x: 1634, y: 1083, labelDy: -16 },
  { id: 'lidcombe', name: 'Lidcombe', lines: ['T1', 'T2', 'T3', 'T6', 'T7'], x: 1724, y: 1083, isInterchange: true, labelDy: -16 },
  { id: 'olympic-park', name: 'Olympic Park', lines: ['T7'], x: 1726, y: 1016, isInterchange: true, labelDy: -16 },
  { id: 'flemington', name: 'Flemington', lines: ['T1', 'T2', 'T3', 'T9'], x: 1749, y: 1083, labelDy: 20 },
  { id: 'homebush', name: 'Homebush', lines: ['T1', 'T2', 'T3', 'T9'], x: 1772, y: 1083, labelDy: -16 },
  { id: 'strathfield', name: 'Strathfield', lines: ['T1', 'T2', 'T3', 'T9'], x: 1793, y: 1083, isInterchange: true, labelDy: 20 },
  { id: 'burwood', name: 'Burwood', lines: ['T1', 'T2', 'T3', 'T9'], x: 1816, y: 1083, labelDy: -16 },
  { id: 'croydon', name: 'Croydon', lines: ['T2', 'T3'], x: 1841, y: 1083, labelDy: 20 },
  { id: 'ashfield', name: 'Ashfield', lines: ['T2', 'T3'], x: 1864, y: 1083, labelDy: -16 },
  { id: 'summer-hill', name: 'Summer Hill', lines: ['T2', 'T3'], x: 1885, y: 1083, labelDy: 20 },
  { id: 'petersham', name: 'Petersham', lines: ['T2', 'T3'], x: 1932, y: 1083, labelDy: 20 },
  { id: 'stanmore', name: 'Stanmore', lines: ['T2', 'T3'], x: 1954, y: 1083, labelDy: -16 },
  { id: 'newtown', name: 'Newtown', lines: ['T2', 'T3'], x: 1978, y: 1083, labelDy: 20 },

  // South-West Corridor (Accessible Stops)
  { id: 'merrylands', name: 'Merrylands', lines: ['T5'], x: 1496, y: 1102, labelDx: -12, labelDy: 4 },
  { id: 'guildford', name: 'Guildford', lines: ['T5'], x: 1472, y: 1124, labelDx: -12, labelDy: 4 },
  { id: 'fairfield', name: 'Fairfield', lines: ['T2', 'T5'], x: 1428, y: 1173, labelDx: -12, labelDy: 4 },
  { id: 'canley-vale', name: 'Canley Vale', lines: ['T2', 'T3', 'T5'], x: 1413, y: 1214, labelDx: -12, labelDy: 4 },
  { id: 'cabramatta', name: 'Cabramatta', lines: ['T2', 'T3', 'T5'], x: 1414, y: 1262, isInterchange: true, labelDx: -12, labelDy: 4 },
  { id: 'warwick-farm', name: 'Warwick Farm', lines: ['T2', 'T3', 'T5'], x: 1414, y: 1308, labelDx: -12, labelDy: 4 },
  { id: 'liverpool', name: 'Liverpool', lines: ['T2', 'T3', 'T5'], x: 1414, y: 1359, isInterchange: true, labelDx: -12, labelDy: 4 },
  { id: 'casula', name: 'Casula', lines: ['T2', 'T5', 'T8'], x: 1414, y: 1407, labelDx: -12, labelDy: 4 },
  { id: 'glenfield', name: 'Glenfield', lines: ['T2', 'T5', 'T8'], x: 1414, y: 1454, isInterchange: true, labelDx: -12, labelDy: 4 },
  { id: 'edmondson-park', name: 'Edmondson Park', lines: ['T2', 'T5'], x: 1267, y: 1483, labelDx: -12, labelDy: 4 },
  { id: 'leppington', name: 'Leppington', lines: ['T2', 'T5'], x: 1221, y: 1483, isInterchange: true, labelDx: -12, labelDy: 4 },

  // Bankstown / Inner West / T3 / T6 / M1 South (Accessible Stops)
  { id: 'berala', name: 'Berala', lines: ['T6'], x: 1683, y: 1130, labelDx: 12, labelDy: 4 },
  { id: 'regents-park', name: 'Regents Park', lines: ['T3', 'T6'], x: 1648, y: 1168, isInterchange: true, labelDx: -12, labelDy: 4 },
  { id: 'sefton', name: 'Sefton', lines: ['T3', 'T6'], x: 1552, y: 1236, labelDy: -16 },
  { id: 'birrong', name: 'Birrong', lines: ['T3', 'T6'], x: 1620, y: 1236, labelDy: 20 },
  { id: 'yagoona', name: 'Yagoona', lines: ['T3', 'T6'], x: 1650, y: 1236, labelDy: -16 },
  { id: 'bankstown', name: 'Bankstown', lines: ['T3', 'T6', 'M1'], x: 1682, y: 1236, isInterchange: true, labelDy: 20 },
  { id: 'punchbowl', name: 'Punchbowl', lines: ['T3', 'M1'], x: 1716, y: 1236, labelDy: -16 },
  { id: 'wiley-park', name: 'Wiley Park', lines: ['T3', 'M1'], x: 1745, y: 1236, labelDy: 20 },
  { id: 'lakemba', name: 'Lakemba', lines: ['T3', 'M1'], x: 1772, y: 1236, labelDy: -16 },
  { id: 'belmore', name: 'Belmore', lines: ['T3', 'M1'], x: 1801, y: 1236, labelDy: 20 },
  { id: 'campsie', name: 'Campsie', lines: ['T3', 'M1'], x: 1828, y: 1236, labelDy: -16 },
  { id: 'canterbury', name: 'Canterbury', lines: ['T3', 'M1'], x: 1855, y: 1236, labelDy: 20 },
  { id: 'hurlstone-park', name: 'Hurlstone Park', lines: ['T3', 'M1'], x: 1882, y: 1236, labelDy: -16 },
  { id: 'dulwich-hill', name: 'Dulwich Hill', lines: ['T3', 'M1'], x: 1911, y: 1236, labelDy: 20 },
  { id: 'marrickville', name: 'Marrickville', lines: ['T3', 'M1'], x: 1936, y: 1236, labelDy: -16 },

  // East Hills / Airport / T8 South (Accessible Stops)
  { id: 'sydenham', name: 'Sydenham', lines: ['T3', 'T4', 'T8', 'M1'], x: 1975, y: 1243, isInterchange: true, labelDx: 12, labelDy: 4 },
  { id: 'st-peters', name: 'St Peters', lines: ['T3', 'T8'], x: 2030, y: 1187, labelDx: -12, labelDy: 4 },
  { id: 'erskineville', name: 'Erskineville', lines: ['T3', 'T8'], x: 2076, y: 1139, labelDx: -12, labelDy: 4 },
  { id: 'turrella', name: 'Turrella', lines: ['T8'], x: 1867, y: 1357, labelDx: -12, labelDy: 4 },
  { id: 'bexley-north', name: 'Bexley North', lines: ['T8'], x: 1821, y: 1407, labelDx: -12, labelDy: 4 },
  { id: 'kingsgrove', name: 'Kingsgrove', lines: ['T8'], x: 1771, y: 1431, labelDy: -16 },
  { id: 'beverly-hills', name: 'Beverly Hills', lines: ['T8'], x: 1737, y: 1431, labelDy: 20 },
  { id: 'narwee', name: 'Narwee', lines: ['T8'], x: 1706, y: 1431, labelDy: -16 },
  { id: 'riverwood', name: 'Riverwood', lines: ['T8'], x: 1669, y: 1431, labelDy: 20 },
  { id: 'padstow', name: 'Padstow', lines: ['T8'], x: 1635, y: 1431, labelDy: -16 },
  { id: 'revesby', name: 'Revesby', lines: ['T8'], x: 1600, y: 1431, labelDy: 20 },
  { id: 'panania', name: 'Panania', lines: ['T8'], x: 1565, y: 1431, labelDy: -16 },
  { id: 'east-hills', name: 'East Hills', lines: ['T8'], x: 1532, y: 1431, labelDy: 20 },
  { id: 'holsworthy', name: 'Holsworthy', lines: ['T8'], x: 1499, y: 1431, labelDy: -16 },
  { id: 'ingleburn', name: 'Ingleburn', lines: ['T8'], x: 1427, y: 1575, labelDx: -12, labelDy: 4 },
  { id: 'minto', name: 'Minto', lines: ['T8'], x: 1427, y: 1625, labelDx: -12, labelDy: 4 },
  { id: 'leumeah', name: 'Leumeah', lines: ['T8'], x: 1427, y: 1673, labelDx: -12, labelDy: 4 },
  { id: 'campbelltown', name: 'Campbelltown', lines: ['T8'], x: 1427, y: 1722, isInterchange: true, labelDx: -12, labelDy: 4 },
  { id: 'macarthur', name: 'Macarthur', lines: ['T8'], x: 1427, y: 1769, labelDx: -12, labelDy: 4 },

  // Illawarra & South Coast Line (Accessible Stops)
  { id: 'tempe', name: 'Tempe', lines: ['T4'], x: 1954, y: 1283, labelDx: -12, labelDy: 4 },
  { id: 'wolli-creek', name: 'Wolli Creek', lines: ['T4', 'T8'], x: 1943, y: 1322, isInterchange: true, labelDx: -12, labelDy: 4 },
  { id: 'arncliffe', name: 'Arncliffe', lines: ['T4'], x: 1943, y: 1357, labelDx: -12, labelDy: 4 },
  { id: 'banksia', name: 'Banksia', lines: ['T4'], x: 1943, y: 1387, labelDx: -12, labelDy: 4 },
  { id: 'rockdale', name: 'Rockdale', lines: ['T4'], x: 1943, y: 1405, labelDx: -12, labelDy: 4 },
  { id: 'kogarah', name: 'Kogarah', lines: ['T4'], x: 1943, y: 1430, labelDx: -12, labelDy: 4 },
  { id: 'carlton', name: 'Carlton', lines: ['T4'], x: 1943, y: 1455, labelDx: -12, labelDy: 4 },
  { id: 'allawah', name: 'Allawah', lines: ['T4'], x: 1943, y: 1479, labelDx: -12, labelDy: 4 },
  { id: 'hurstville', name: 'Hurstville', lines: ['T4'], x: 1943, y: 1502, isInterchange: true, labelDx: -12, labelDy: 4 },
  { id: 'penshurst', name: 'Penshurst', lines: ['T4'], x: 1943, y: 1527, labelDx: -12, labelDy: 4 },
  { id: 'mortdale', name: 'Mortdale', lines: ['T4'], x: 1943, y: 1551, labelDx: -12, labelDy: 4 },
  { id: 'oatley', name: 'Oatley', lines: ['T4'], x: 1943, y: 1575, labelDx: -12, labelDy: 4 },
  { id: 'como', name: 'Como', lines: ['T4'], x: 1943, y: 1599, labelDx: -12, labelDy: 4 },
  { id: 'jannali', name: 'Jannali', lines: ['T4'], x: 1943, y: 1625, labelDx: -12, labelDy: 4 },
  { id: 'sutherland', name: 'Sutherland', lines: ['T4'], x: 1943, y: 1649, isInterchange: true, labelDx: -12, labelDy: 4 },
  { id: 'loftus', name: 'Loftus', lines: ['T4'], x: 1943, y: 1697, labelDx: -12, labelDy: 4 },
  { id: 'engadine', name: 'Engadine', lines: ['T4'], x: 1943, y: 1720, labelDx: -12, labelDy: 4 },
  { id: 'heathcote', name: 'Heathcote', lines: ['T4'], x: 1943, y: 1744, labelDx: -12, labelDy: 4 },
  { id: 'waterfall', name: 'Waterfall', lines: ['T4'], x: 1943, y: 1769, labelDx: -12, labelDy: 4 },

  // Cronulla Branch
  { id: 'kirrawee', name: 'Kirrawee', lines: ['T4'], x: 2069, y: 1673, labelDy: -16 },
  { id: 'gymea', name: 'Gymea', lines: ['T4'], x: 2103, y: 1673, labelDy: 20 },
  { id: 'miranda', name: 'Miranda', lines: ['T4'], x: 2136, y: 1673, labelDy: -16 },
  { id: 'caringbah', name: 'Caringbah', lines: ['T4'], x: 2171, y: 1673, labelDy: 20 },
  { id: 'woolooware', name: 'Woolooware', lines: ['T4'], x: 2207, y: 1673, labelDy: -16 },
  { id: 'cronulla', name: 'Cronulla', lines: ['T4'], x: 2241, y: 1673, isInterchange: true, labelDy: 20 },

  // Airport Line
  { id: 'international-airport', name: 'International Airport', lines: ['T8'], x: 2080, y: 1297, labelDx: 12, labelDy: 4 },
  { id: 'domestic-airport', name: 'Domestic Airport', lines: ['T8'], x: 2126, y: 1250, labelDx: 12, labelDy: 4 },
  { id: 'mascot', name: 'Mascot', lines: ['T8'], x: 2140, y: 1201, labelDx: 12, labelDy: 4 },
  { id: 'green-square', name: 'Green Square', lines: ['T8'], x: 2140, y: 1150, labelDx: 12, labelDy: 4 },

  // Northern Line T9: North Strathfield -> Hornsby -> Berowra
  { id: 'north-strathfield', name: 'North Strathfield', lines: ['T9'], x: 1782, y: 1014, labelDx: -12, labelDy: 4 },
  { id: 'concord-west', name: 'Concord West', lines: ['T9'], x: 1782, y: 934, labelDx: -12, labelDy: 4 },
  { id: 'rhodes', name: 'Rhodes', lines: ['T9'], x: 1783, y: 886, labelDx: -12, labelDy: 4 },
  { id: 'meadowbank', name: 'Meadowbank', lines: ['T9'], x: 1783, y: 836, labelDx: -12, labelDy: 4 },
  { id: 'west-ryde', name: 'West Ryde', lines: ['T9'], x: 1783, y: 786, labelDx: -12, labelDy: 4 },
  { id: 'denistone', name: 'Denistone', lines: ['T9'], x: 1783, y: 741, labelDx: -12, labelDy: 4 },
  { id: 'eastwood', name: 'Eastwood', lines: ['T9'], x: 1783, y: 691, labelDx: -12, labelDy: 4 },
  { id: 'epping', name: 'Epping', lines: ['T9', 'M1'], x: 1783, y: 627, isInterchange: true, labelDx: -14, labelDy: -8 },
  { id: 'cheltenham', name: 'Cheltenham', lines: ['T9'], x: 1783, y: 582, labelDx: -12, labelDy: 4 },
  { id: 'beecroft', name: 'Beecroft', lines: ['T9'], x: 1783, y: 546, labelDx: -12, labelDy: 4 },
  { id: 'pennant-hills', name: 'Pennant Hills', lines: ['T9'], x: 1783, y: 509, labelDx: -12, labelDy: 4 },
  { id: 'thornleigh', name: 'Thornleigh', lines: ['T9'], x: 1783, y: 473, labelDx: -12, labelDy: 4 },
  { id: 'normanhurst', name: 'Normanhurst', lines: ['T9'], x: 1783, y: 436, labelDx: -12, labelDy: 4 },
  { id: 'hornsby', name: 'Hornsby', lines: ['T1', 'T9'], x: 1787, y: 401, isInterchange: true, labelDx: -14, labelDy: 4 },
  { id: 'asquith', name: 'Asquith', lines: ['T1'], x: 1787, y: 363, labelDx: -12, labelDy: 4 },
  { id: 'mount-colah', name: 'Mount Colah', lines: ['T1'], x: 1787, y: 326, labelDx: -12, labelDy: 4 },
  { id: 'berowra', name: 'Berowra', lines: ['T1'], x: 1787, y: 254, labelDx: -12, labelDy: 4 },

  // Metro M1 North West & City
  { id: 'tallawong', name: 'Tallawong', lines: ['M1'], x: 1354, y: 627, isInterchange: true, labelDy: -16 },
  { id: 'rouse-hill', name: 'Rouse Hill', lines: ['M1'], x: 1407, y: 627, labelDy: 20 },
  { id: 'kellyville', name: 'Kellyville', lines: ['M1'], x: 1450, y: 627, labelDy: -16 },
  { id: 'bella-vista', name: 'Bella Vista', lines: ['M1'], x: 1498, y: 627, labelDy: 20 },
  { id: 'norwest', name: 'Norwest', lines: ['M1'], x: 1544, y: 627, labelDy: -16 },
  { id: 'hills-showground', name: 'Hills Showground', lines: ['M1'], x: 1590, y: 627, labelDy: 20 },
  { id: 'castle-hill', name: 'Castle Hill', lines: ['M1'], x: 1635, y: 627, labelDy: -16 },
  { id: 'cherrybrook', name: 'Cherrybrook', lines: ['M1'], x: 1680, y: 627, labelDy: 20 },
  { id: 'macquarie-university', name: 'Macquarie University', lines: ['M1'], x: 1828, y: 627, labelDy: -16 },
  { id: 'macquarie-park', name: 'Macquarie Park', lines: ['M1'], x: 1862, y: 627, labelDy: 20 },
  { id: 'north-ryde', name: 'North Ryde', lines: ['M1'], x: 1896, y: 627, labelDy: -16 },
  { id: 'crows-nest', name: 'Crows Nest', lines: ['M1'], x: 2048, y: 650, labelDx: 12, labelDy: 4 },
  { id: 'victoria-cross', name: 'Victoria Cross', lines: ['M1'], x: 2068, y: 687, labelDx: 12, labelDy: 4 },
  { id: 'barangaroo', name: 'Barangaroo', lines: ['M1'], x: 2069, y: 826, labelDx: -12, labelDy: 4 },

  // CBD, Inner South & Eastern Suburbs (Accessible Stops)
  { id: 'redfern', name: 'Redfern', lines: ['T1', 'T2', 'T3', 'T4', 'T8', 'T9'], x: 2108, y: 1073, isInterchange: true, labelDx: -12, labelDy: 4 },
  { id: 'central', name: 'Central', lines: ['T1', 'T2', 'T3', 'T4', 'T8', 'T9', 'M1'], x: 2122, y: 1018, isInterchange: true, labelDx: -14, labelDy: 4 },
  { id: 'town-hall', name: 'Town Hall', lines: ['T1', 'T2', 'T3', 'T4', 'T8', 'T9'], x: 2122, y: 945, isInterchange: true, labelDx: -12, labelDy: 4 },
  { id: 'wynyard', name: 'Wynyard', lines: ['T1', 'T2', 'T3', 'T8', 'T9'], x: 2122, y: 896, isInterchange: true, labelDx: -12, labelDy: 4 },
  { id: 'circular-quay', name: 'Circular Quay', lines: ['T2', 'T8'], x: 2194, y: 841, isInterchange: true, labelDy: -14 },
  { id: 'st-james', name: 'St James', lines: ['T2', 'T8'], x: 2258, y: 945, labelDx: 12, labelDy: 4 },
  { id: 'museum', name: 'Museum', lines: ['T2', 'T8'], x: 2217, y: 977, labelDx: 12, labelDy: 4 },
  { id: 'waterloo', name: 'Waterloo', lines: ['M1'], x: 2167, y: 1067, labelDx: 12, labelDy: 4 },
  { id: 'gadigal', name: 'Gadigal', lines: ['M1'], x: 2167, y: 947, labelDx: 12, labelDy: 4 },
  { id: 'martin-place', name: 'Martin Place', lines: ['T4', 'M1'], x: 2167, y: 921, isInterchange: true, labelDy: -14 },
  { id: 'kings-cross', name: 'Kings Cross', lines: ['T4'], x: 2286, y: 921, labelDy: -14 },
  { id: 'edgecliff', name: 'Edgecliff', lines: ['T4'], x: 2310, y: 921, labelDy: 20 },
  { id: 'bondi-junction', name: 'Bondi Junction', lines: ['T4'], x: 2355, y: 921, isInterchange: true, labelDx: 12, labelDy: 4 },

  // North Shore Line: Milsons Point -> Waitara
  { id: 'milsons-point', name: 'Milsons Point', lines: ['T1', 'T9'], x: 2099, y: 761, labelDx: 12, labelDy: 4 },
  { id: 'north-sydney', name: 'North Sydney', lines: ['T1', 'T9'], x: 2082, y: 740, labelDx: 12, labelDy: 4 },
  { id: 'waverton', name: 'Waverton', lines: ['T1', 'T9'], x: 2050, y: 706, labelDx: 12, labelDy: 4 },
  { id: 'wollstonecraft', name: 'Wollstonecraft', lines: ['T1', 'T9'], x: 2032, y: 688, labelDx: 12, labelDy: 4 },
  { id: 'st-leonards', name: 'St Leonards', lines: ['T1', 'T9'], x: 2014, y: 669, isInterchange: true, labelDx: 12, labelDy: 4 },
  { id: 'artarmon', name: 'Artarmon', lines: ['T1', 'T9'], x: 1995, y: 648, labelDx: 12, labelDy: 4 },
  { id: 'chatswood', name: 'Chatswood', lines: ['T1', 'T9', 'M1'], x: 1960, y: 618, isInterchange: true, labelDx: 12, labelDy: 4 },
  { id: 'roseville', name: 'Roseville', lines: ['T1', 'T9'], x: 1945, y: 595, labelDx: 12, labelDy: 4 },
  { id: 'lindfield', name: 'Lindfield', lines: ['T1', 'T9'], x: 1926, y: 577, labelDx: 12, labelDy: 4 },
  { id: 'killara', name: 'Killara', lines: ['T1', 'T9'], x: 1907, y: 555, labelDx: 12, labelDy: 4 },
  { id: 'gordon', name: 'Gordon', lines: ['T1', 'T9'], x: 1890, y: 536, isInterchange: true, labelDx: 12, labelDy: 4 },
  { id: 'pymble', name: 'Pymble', lines: ['T1', 'T9'], x: 1875, y: 515, labelDx: 12, labelDy: 4 },
  { id: 'turramurra', name: 'Turramurra', lines: ['T1', 'T9'], x: 1857, y: 495, labelDx: 12, labelDy: 4 },
  { id: 'warrawee', name: 'Warrawee', lines: ['T1', 'T9'], x: 1838, y: 476, labelDx: 12, labelDy: 4 },
  { id: 'wahroonga', name: 'Wahroonga', lines: ['T1', 'T9'], x: 1820, y: 455, labelDx: 12, labelDy: 4 },
  { id: 'waitara', name: 'Waitara', lines: ['T1', 'T9'], x: 1803, y: 436, labelDx: 12, labelDy: 4 },
];

const STATION_BY_ID = RAW_STATIONS.reduce((acc, st) => {
  acc[st.id] = st;
  return acc;
}, {});

const BLUE_MOUNTAINS_LEFT_LINE = {
  id: 'BMT_LEFT',
  name: 'Blue Mountains Line (West)',
  color: '#F4A100',
  points: '350,848 1030,848',
};

function getStationColors(lines) {
  const uniqueCodes = Array.from(new Set(lines || []));
  const colors = uniqueCodes.map(
    (code) => LINE_BY_CODE[code]?.color || '#005AA3'
  );
  return {
    primaryColor: colors[0] || '#005AA3',
    colors: colors.length > 0 ? colors : ['#005AA3'],
  };
}

function describeArcPath(cx, cy, radius, startDeg, endDeg) {
  const toRad = (deg) => ((deg - 90) * Math.PI) / 180;
  const start = toRad(startDeg);
  const end = toRad(endDeg);
  const x1 = cx + radius * Math.cos(start);
  const y1 = cy + radius * Math.sin(start);
  const x2 = cx + radius * Math.cos(end);
  const y2 = cy + radius * Math.sin(end);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}`;
}

function getPagePinchDistance(touches) {
  if (!touches || touches.length < 2) return null;
  const dx = touches[0].pageX - touches[1].pageX;
  const dy = touches[0].pageY - touches[1].pageY;
  return Math.hypot(dx, dy);
}

function getPagePinchMidpoint(touches) {
  return {
    x: (touches[0].pageX + touches[1].pageX) / 2,
    y: (touches[0].pageY + touches[1].pageY) / 2,
  };
}

function notifyError(title, message) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.alert(`${title}: ${message}`);
    return;
  }
  Alert.alert(title, message);
}

function formatNominatimAddress(data, fallbackCoords) {
  const addr = data?.address || {};
  const streetLine = [addr.house_number, addr.road || addr.pedestrian || addr.footway]
    .filter(Boolean)
    .join(' ');
  const suburbOrCity =
    addr.suburb || addr.neighbourhood || addr.city || addr.town || addr.village || '';
  const parts = [
    data?.name && !streetLine.includes(data.name) ? data.name : null,
    streetLine || null,
    suburbOrCity || null,
    addr.state || null,
    addr.postcode || null,
  ].filter(Boolean);

  if (parts.length > 0) {
    return parts.join(', ');
  }
  if (data?.display_name) {
    return data.display_name;
  }
  return fallbackCoords;
}

function stackLogsByPlace(items) {
  const map = new Map();

  for (const log of items) {
    const cleanName = (log.restaurant_name || 'Unknown Venue').trim();
    const cleanAddr = (log.address || '').trim();
    const key = `${cleanName.toLowerCase()}||${cleanAddr.toLowerCase()}`;

    if (!map.has(key)) {
      map.set(key, {
        key,
        restaurant_name: cleanName,
        address: cleanAddr || null,
        logs: [log],
      });
    } else {
      map.get(key).logs.push(log);
    }
  }

  return Array.from(map.values()).map((group) => {
    const validRatings = group.logs
      .map((l) => Number(l.rating))
      .filter((n) => !Number.isNaN(n));
    const avgRating =
      validRatings.length > 0
        ? (
            validRatings.reduce((sum, n) => sum + n, 0) / validRatings.length
          ).toFixed(1)
        : null;

    return {
      ...group,
      avgRating,
      visitCount: group.logs.length,
    };
  });
}

// --- 4. MAIN APP ---
export default function App() {
  const [showWelcome, setShowWelcome] = useState(true);
  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [selectedStation, setSelectedStation] = useState(null);
  const [randomPickStation, setRandomPickStation] = useState(null);
  const [statsVisible, setStatsVisible] = useState(false);

  // Expanded stacked place keys inside station logs
  const [expandedPlaceKeys, setExpandedPlaceKeys] = useState({});

  // Stats drilldown views:
  // null | 'ranked' | 'stations-alpha' | 'visit-counts' | 'line-detail'
  const [statsDrilldown, setStatsDrilldown] = useState(null);
  const [rankedSortOrder, setRankedSortOrder] = useState('desc');
  const [visitSortOrder, setVisitSortOrder] = useState('desc');
  const [selectedLineCode, setSelectedLineCode] = useState(null);

  const [zoomLabel, setZoomLabel] = useState(Math.round(INITIAL_SCALE * 100));

  const [editingLogId, setEditingLogId] = useState(null);
  const [restaurantName, setRestaurantName] = useState('');
  const [address, setAddress] = useState('');
  const [fetchingLocation, setFetchingLocation] = useState(false);
  const [ratingText, setRatingText] = useState('8.5');
  const [easilyAccessible, setEasilyAccessible] = useState(null);
  const [accessibleToilet, setAccessibleToilet] = useState(null);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const viewportRef = useRef(null);
  const scaleVal = useRef(new Animated.Value(INITIAL_SCALE)).current;
  const txVal = useRef(new Animated.Value(INITIAL_TX)).current;
  const tyVal = useRef(new Animated.Value(INITIAL_TY)).current;

  const stateRef = useRef({
    scale: INITIAL_SCALE,
    tx: INITIAL_TX,
    ty: INITIAL_TY,
    startScale: INITIAL_SCALE,
    startTx: INITIAL_TX,
    startTy: INITIAL_TY,
    startDist: null,
    startMid: null,
    isPinching: false,
    viewportX: 0,
    viewportY: 0,
  });

  const togglePlaceStack = (key) => {
    setExpandedPlaceKeys((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const resetStatsDrilldown = () => {
    setStatsDrilldown(null);
    setSelectedLineCode(null);
  };

  const resetFormState = () => {
    setEditingLogId(null);
    setRestaurantName('');
    setAddress('');
    setRatingText('8.5');
    setEasilyAccessible(null);
    setAccessibleToilet(null);
    setNotes('');
  };

  const openStationModal = (station) => {
    resetFormState();
    setExpandedPlaceKeys({});
    setSelectedStation(station);
  };

  const closeStationModal = () => {
    resetFormState();
    setExpandedPlaceKeys({});
    setSelectedStation(null);
  };

  const measureViewport = () => {
    if (viewportRef.current && viewportRef.current.measureInWindow) {
      viewportRef.current.measureInWindow((x, y) => {
        stateRef.current.viewportX = x || 0;
        stateRef.current.viewportY = y || 0;
      });
    }
  };

  const fetchAllLogs = async () => {
    setLoadingLogs(true);
    const { data, error } = await supabase
      .from('schnitzel_logs')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      notifyError('Database Error', error.message);
    } else if (data) {
      setLogs(data);
    }
    setLoadingLogs(false);
  };

  useEffect(() => {
    fetchAllLogs();
  }, []);

  const logCountsByStation = useMemo(() => {
    const counts = {};
    for (const log of logs) {
      counts[log.station_id] = (counts[log.station_id] || 0) + 1;
    }
    return counts;
  }, [logs]);

  const sortedLogsList = useMemo(() => {
    const copy = [...logs].filter((log) => !Number.isNaN(Number(log.rating)));
    copy.sort((a, b) => {
      const diff = Number(b.rating) - Number(a.rating);
      return rankedSortOrder === 'desc' ? diff : -diff;
    });
    return copy;
  }, [logs, rankedSortOrder]);

  const alphabeticalStations = useMemo(() => {
    return [...RAW_STATIONS]
      .sort((a, b) => a.name.localeCompare(b.name, 'en-AU'))
      .map((st) => {
        const count = logCountsByStation[st.id] || 0;
        return {
          ...st,
          visitCount: count,
          visited: count > 0,
        };
      });
  }, [logCountsByStation]);

  const sortedStationsByVisits = useMemo(() => {
    const list = RAW_STATIONS.map((st) => ({
      ...st,
      visitCount: logCountsByStation[st.id] || 0,
    }));
    list.sort((a, b) => {
      const diff = b.visitCount - a.visitCount;
      if (diff !== 0) {
        return visitSortOrder === 'desc' ? diff : -diff;
      }
      return a.name.localeCompare(b.name, 'en-AU');
    });
    return list;
  }, [logCountsByStation, visitSortOrder]);

  const activeLineDetail = useMemo(() => {
    if (!selectedLineCode) return null;
    const meta = LINE_BY_CODE[selectedLineCode] || {
      code: selectedLineCode,
      name: selectedLineCode,
      color: '#005AA3',
    };
    const stationsOnLine = RAW_STATIONS.filter((st) =>
      st.lines.includes(selectedLineCode)
    ).map((st) => {
      const count = logCountsByStation[st.id] || 0;
      return {
        ...st,
        visitCount: count,
        done: count > 0,
      };
    });
    const doneCount = stationsOnLine.filter((st) => st.done).length;
    const pct =
      stationsOnLine.length > 0
        ? Math.round((doneCount / stationsOnLine.length) * 100)
        : 0;

    return {
      ...meta,
      stations: stationsOnLine,
      doneCount,
      totalCount: stationsOnLine.length,
      pct,
    };
  }, [selectedLineCode, logCountsByStation]);

  const statsSummary = useMemo(() => {
    const totalStations = RAW_STATIONS.length;
    const visitedStationIds = Object.keys(logCountsByStation).filter(
      (id) => logCountsByStation[id] > 0 && STATION_BY_ID[id]
    );
    const visitedCount = visitedStationIds.length;

    let earliestDate = null;
    for (const log of logs) {
      if (log.created_at) {
        const d = new Date(log.created_at);
        if (!Number.isNaN(d.getTime())) {
          if (!earliestDate || d < earliestDate) {
            earliestDate = d;
          }
        }
      }
    }
    const dateStartedLabel = earliestDate
      ? earliestDate.toLocaleDateString('en-AU', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : null;

    let maxVisits = 0;
    for (const id of visitedStationIds) {
      if (logCountsByStation[id] > maxVisits) {
        maxVisits = logCountsByStation[id];
      }
    }
    const topStations = visitedStationIds
      .filter((id) => logCountsByStation[id] === maxVisits)
      .map((id) => STATION_BY_ID[id]?.name || id);

    let highestLog = null;
    for (const log of logs) {
      const r = Number(log.rating);
      if (!Number.isNaN(r)) {
        if (!highestLog || r > Number(highestLog.rating)) {
          highestLog = log;
        }
      }
    }

    const highestStationName = highestLog
      ? STATION_BY_ID[highestLog.station_id]?.name || highestLog.station_id
      : null;

    const lineStats = LINE_META.map((line) => {
      const stationsOnLine = RAW_STATIONS.filter((st) =>
        st.lines.includes(line.code)
      );
      const stationIdsOnLine = new Set(stationsOnLine.map((st) => st.id));
      const visitedOnLine = stationsOnLine.filter(
        (st) => (logCountsByStation[st.id] || 0) > 0
      ).length;

      const lineLogs = logs.filter((log) => stationIdsOnLine.has(log.station_id));
      let avgRating = null;
      if (lineLogs.length > 0) {
        const sum = lineLogs.reduce((acc, item) => acc + Number(item.rating), 0);
        avgRating = (sum / lineLogs.length).toFixed(1);
      }

      const pct =
        stationsOnLine.length > 0
          ? Math.round((visitedOnLine / stationsOnLine.length) * 100)
          : 0;

      return {
        ...line,
        total: stationsOnLine.length,
        visited: visitedOnLine,
        pct,
        avgRating,
        logCount: lineLogs.length,
      };
    });

    return {
      totalStations,
      visitedCount,
      dateStartedLabel,
      maxVisits,
      topStations,
      highestLog,
      highestStationName,
      totalLogs: logs.length,
      lineStats,
    };
  }, [logs, logCountsByStation]);

  const handlePickRandomStation = () => {
    if (RAW_STATIONS.length === 0) return;

    const weighted = RAW_STATIONS.map((station) => {
      const count = logCountsByStation[station.id] || 0;
      const weight = 1 / Math.pow(count + 1, 2);
      return { station, weight };
    });

    const totalWeight = weighted.reduce((sum, item) => sum + item.weight, 0);
    let randomThreshold = Math.random() * totalWeight;

    let chosen = weighted[0].station;
    for (const item of weighted) {
      randomThreshold -= item.weight;
      if (randomThreshold <= 0) {
        chosen = item.station;
        break;
      }
    }

    setRandomPickStation(chosen);
  };

  const reverseGeocodeWeb = async (latitude, longitude) => {
    const fallbackCoords = `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      latitude
    )}&lon=${encodeURIComponent(longitude)}&addressdetails=1`;

    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
      },
    });
    if (!response.ok) {
      return fallbackCoords;
    }
    const json = await response.json();
    return formatNominatimAddress(json, fallbackCoords);
  };

  const handleUseCurrentLocation = async () => {
    setFetchingLocation(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setFetchingLocation(false);
        notifyError(
          'Location Permission Denied',
          'Allow location access in your device settings to auto-fill your current address.'
        );
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const { latitude, longitude } = position.coords;
      const fallbackCoords = `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;

      if (Platform.OS === 'web') {
        const streetAddress = await reverseGeocodeWeb(latitude, longitude);
        setAddress(streetAddress);
      } else {
        const places = await Location.reverseGeocodeAsync({ latitude, longitude });
        if (places && places.length > 0) {
          const p = places[0];
          const streetPart = [p.streetNumber, p.street].filter(Boolean).join(' ');
          const localityPart = [p.city || p.subregion, p.region, p.postalCode]
            .filter(Boolean)
            .join(' ');
          const formatted = [
            p.name && p.name !== streetPart ? p.name : null,
            streetPart,
            localityPart,
          ]
            .filter(Boolean)
            .join(', ');

          setAddress(formatted || (await reverseGeocodeWeb(latitude, longitude)));
        } else {
          setAddress(await reverseGeocodeWeb(latitude, longitude));
        }
      }
    } catch (err) {
      notifyError(
        'Location Unavailable',
        err?.message || 'Could not determine your current address.'
      );
    } finally {
      setFetchingLocation(false);
    }
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (evt) => {
        measureViewport();
        const touches = evt.nativeEvent.touches || [];
        stateRef.current.startScale = stateRef.current.scale;
        stateRef.current.startTx = stateRef.current.tx;
        stateRef.current.startTy = stateRef.current.ty;

        if (touches.length >= 2) {
          stateRef.current.isPinching = true;
          stateRef.current.startDist = getPagePinchDistance(touches);
          stateRef.current.startMid = getPagePinchMidpoint(touches);
        } else {
          stateRef.current.isPinching = false;
          stateRef.current.startDist = null;
          stateRef.current.startMid = null;
        }
      },
      onPanResponderMove: (evt, gestureState) => {
        const touches = evt.nativeEvent.touches || [];

        if (touches.length >= 2) {
          const dist = getPagePinchDistance(touches);
          const mid = getPagePinchMidpoint(touches);

          if (!stateRef.current.isPinching || !stateRef.current.startDist || !stateRef.current.startMid) {
            stateRef.current.isPinching = true;
            stateRef.current.startDist = dist;
            stateRef.current.startMid = mid;
            stateRef.current.startScale = stateRef.current.scale;
            stateRef.current.startTx = stateRef.current.tx;
            stateRef.current.startTy = stateRef.current.ty;
            return;
          }

          if (dist && stateRef.current.startDist > 0) {
            const pinchRatio = dist / stateRef.current.startDist;
            const nextScale = Math.min(
              MAX_SCALE,
              Math.max(MIN_SCALE, stateRef.current.startScale * pinchRatio)
            );

            const localStartMidX = stateRef.current.startMid.x - stateRef.current.viewportX;
            const localStartMidY = stateRef.current.startMid.y - stateRef.current.viewportY;
            const localCurrMidX = mid.x - stateRef.current.viewportX;
            const localCurrMidY = mid.y - stateRef.current.viewportY;

            const canvasPtX = (localStartMidX - stateRef.current.startTx) / stateRef.current.startScale;
            const canvasPtY = (localStartMidY - stateRef.current.startTy) / stateRef.current.startScale;

            const nextTx = localCurrMidX - canvasPtX * nextScale;
            const nextTy = localCurrMidY - canvasPtY * nextScale;

            stateRef.current.scale = nextScale;
            stateRef.current.tx = nextTx;
            stateRef.current.ty = nextTy;

            scaleVal.setValue(nextScale);
            txVal.setValue(nextTx);
            tyVal.setValue(nextTy);
            setZoomLabel(Math.round(nextScale * 100));
          }
        } else if (!stateRef.current.isPinching) {
          const nextTx = stateRef.current.startTx + gestureState.dx;
          const nextTy = stateRef.current.startTy + gestureState.dy;
          stateRef.current.tx = nextTx;
          stateRef.current.ty = nextTy;
          txVal.setValue(nextTx);
          tyVal.setValue(nextTy);
        }
      },
      onPanResponderRelease: (evt) => {
        const remaining = evt.nativeEvent.touches || [];
        if (remaining.length >= 2) {
          stateRef.current.isPinching = true;
          stateRef.current.startDist = getPagePinchDistance(remaining);
          stateRef.current.startMid = getPagePinchMidpoint(remaining);
          stateRef.current.startScale = stateRef.current.scale;
          stateRef.current.startTx = stateRef.current.tx;
          stateRef.current.startTy = stateRef.current.ty;
          return;
        }

        stateRef.current.isPinching = false;
        stateRef.current.startDist = null;
        stateRef.current.startMid = null;
      },
    })
  ).current;

  const stationLogs = useMemo(() => {
    if (!selectedStation) return [];
    return logs.filter((item) => item.station_id === selectedStation.id);
  }, [logs, selectedStation]);

  const stackedStationPlaces = useMemo(() => {
    return stackLogsByPlace(stationLogs);
  }, [stationLogs]);

  const stationAverage = useMemo(() => {
    if (stationLogs.length === 0) return null;
    const sum = stationLogs.reduce((acc, item) => acc + Number(item.rating), 0);
    return (sum / stationLogs.length).toFixed(1);
  }, [stationLogs]);

  const handleStartEditLog = (log) => {
    setEditingLogId(log.id);
    setRestaurantName(log.restaurant_name || '');
    setAddress(log.address || '');
    setRatingText(String(log.rating ?? '8.5'));
    setEasilyAccessible(
      typeof log.easily_accessible === 'boolean' ? log.easily_accessible : null
    );
    setAccessibleToilet(
      typeof log.accessible_toilet === 'boolean' ? log.accessible_toilet : null
    );
    setNotes(log.notes || '');
  };

  const handleSaveLog = async () => {
    if (!selectedStation) return;

    const trimmedRestaurant = restaurantName.trim();
    const numericRating = parseFloat(ratingText);

    if (!trimmedRestaurant) {
      notifyError('Missing Restaurant', 'Please enter a restaurant or pub name.');
      return;
    }
    if (Number.isNaN(numericRating) || numericRating < 0 || numericRating > 10) {
      notifyError('Invalid Rating', 'Please enter a schnitzel rating between 0 and 10.');
      return;
    }

    const payload = {
      station_id: selectedStation.id,
      restaurant_name: trimmedRestaurant,
      address: address.trim() || null,
      rating: numericRating,
      easily_accessible: easilyAccessible,
      accessible_toilet: accessibleToilet,
      notes: notes.trim() || null,
    };

    setSaving(true);

    if (editingLogId) {
      const { data, error } = await supabase
        .from('schnitzel_logs')
        .update(payload)
        .eq('id', editingLogId)
        .select()
        .single();

      setSaving(false);

      if (error) {
        notifyError('Could Not Update Log', error.message);
        return;
      }

      if (data) {
        setLogs((prev) =>
          prev.map((item) => (item.id === editingLogId ? data : item))
        );
      } else {
        await fetchAllLogs();
      }
      resetFormState();
      return;
    }

    const { data, error } = await supabase
      .from('schnitzel_logs')
      .insert([payload])
      .select()
      .single();

    setSaving(false);

    if (error) {
      notifyError('Could Not Save Log', error.message);
      return;
    }

    if (data) {
      setLogs((prev) => [data, ...prev]);
      resetFormState();
    }
  };

  const executeDeleteLog = async (logId) => {
    setSaving(true);
    const { error } = await supabase
      .from('schnitzel_logs')
      .delete()
      .eq('id', logId);
    setSaving(false);

    if (error) {
      notifyError('Could Not Delete Log', error.message);
      return;
    }

    setLogs((prev) => prev.filter((item) => item.id !== logId));
    if (editingLogId === logId) {
      resetFormState();
    }
  };

  const handleDeleteLog = (log) => {
    const promptMessage = `Remove "${log.restaurant_name}" (${log.rating} / 10)?`;

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const confirmed = window.confirm(promptMessage);
      if (confirmed) {
        executeDeleteLog(log.id);
      }
      return;
    }

    Alert.alert('Delete Schnitzel Log', promptMessage, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => executeDeleteLog(log.id),
      },
    ]);
  };

  const renderIsolatedLineSchematic = (lineDetail) => {
    const count = lineDetail.stations.length;
    if (count === 0) return null;

    const stepX = 76;
    const padX = 48;
    const svgW = Math.max(340, padX * 2 + (count - 1) * stepX);
    const svgH = 148;
    const trackY = 64;

    return (
      <View style={styles.schematicCard}>
        <Text style={styles.summaryLabel}>ISOLATED LINE TRACK VIEW</Text>
        <Text style={styles.schematicHint}>
          Filled nodes = visited/done • Hollow nodes = unvisited • Tap a node to log
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={true} style={{ marginTop: 10 }}>
          <Svg width={svgW} height={svgH}>
            {count > 1 && (
              <Line
                x1={padX}
                y1={trackY}
                x2={padX + (count - 1) * stepX}
                y2={trackY}
                stroke={lineDetail.color}
                strokeWidth={7}
                strokeLinecap="round"
              />
            )}

            {lineDetail.stations.map((st, index) => {
              const cx = padX + index * stepX;
              const isAbove = index % 2 === 0;
              const labelY = isAbove ? trackY - 22 : trackY + 32;

              return (
                <G
                  key={st.id}
                  onPress={() => {
                    resetStatsDrilldown();
                    setStatsVisible(false);
                    openStationModal(st);
                  }}
                >
                  <Circle
                    cx={cx}
                    cy={trackY}
                    r={11}
                    fill={st.done ? lineDetail.color : '#FFFFFF'}
                    stroke={lineDetail.color}
                    strokeWidth={3.5}
                  />
                  {st.done && <Circle cx={cx} cy={trackY} r={4} fill="#FFFFFF" />}
                  <SvgText
                    x={cx}
                    y={labelY}
                    fontSize={11}
                    fontWeight={st.done ? '800' : '600'}
                    fontFamily={APP_FONT_FAMILY}
                    fill={st.done ? '#0F172A' : '#64748B'}
                    textAnchor="middle"
                  >
                    {st.name.length > 13 ? `${st.name.slice(0, 12)}…` : st.name}
                  </SvgText>
                </G>
              );
            })}
          </Svg>
        </ScrollView>
      </View>
    );
  };

  return (
    <View style={styles.rootContainer}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={styles.title}>Sydney Rail Schnitzel Map</Text>
            <Text style={styles.subtitle}>
              Tap any accessible station • {zoomLabel}%
            </Text>
          </View>

          <View style={styles.headerActions}>
            {loadingLogs && (
              <ActivityIndicator size="small" color="#005AA3" style={{ marginRight: 4 }} />
            )}

            <Pressable
              style={styles.statsBtn}
              onPress={() => {
                resetStatsDrilldown();
                setStatsVisible(true);
              }}
            >
              <Text style={styles.statsBtnText}>📊 Stats</Text>
            </Pressable>

            <Pressable style={styles.randomBtn} onPress={handlePickRandomStation}>
              <Text style={styles.randomBtnText}>🎲 Random</Text>
            </Pressable>
          </View>
        </View>

        <View
          ref={viewportRef}
          onLayout={measureViewport}
          style={styles.gestureViewport}
          {...panResponder.panHandlers}
        >
          <Animated.View
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: CANVAS_W,
              height: CANVAS_H,
              backgroundColor: '#FFFFFF',
              transformOrigin: '0px 0px',
              transform: [
                { translateX: txVal },
                { translateY: tyVal },
                { scale: scaleVal },
              ],
            }}
          >
            <Image
              source={MAP_IMAGE_SOURCE}
              style={{
                position: 'absolute',
                left: MAP_OFFSET_X,
                top: 0,
                width: MAP_W,
                height: MAP_H,
              }}
              resizeMode="stretch"
            />

            <Svg
              width={CANVAS_W}
              height={CANVAS_H}
              viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
              style={StyleSheet.absoluteFill}
            >
              <Polyline
                points={BLUE_MOUNTAINS_LEFT_LINE.points}
                fill="none"
                stroke={BLUE_MOUNTAINS_LEFT_LINE.color}
                strokeWidth={7}
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {RAW_STATIONS.map((station) => {
                const count = logCountsByStation[station.id] || 0;
                const isVisited = count > 0;
                const isSelected = selectedStation?.id === station.id;
                const baseRadius = station.isInterchange ? 8 : 6;
                const { primaryColor, colors } = getStationColors(station.lines);
                const multiLineRadius = baseRadius + 4.5;
                const isMountainStation =
                  station.x < 985 && station.y > 800 && station.y < 890;
                const labelX = station.x + (station.labelDx ?? (isMountainStation ? 4 : 0));
                const labelY = station.y + (station.labelDy ?? (isMountainStation ? -10 : -14));
                const labelAngle = station.labelAngle ?? (isMountainStation ? -45 : 0);

                return (
                  <G key={station.id}>
                    {isVisited && (
                      <Circle
                        cx={station.x}
                        cy={station.y}
                        r={15}
                        fill={primaryColor}
                        opacity={0.32}
                      />
                    )}

                    {isVisited && colors.length > 1 &&
                      colors.map((lineColor, idx) => {
                        const startDeg = (360 / colors.length) * idx;
                        const endDeg = (360 / colors.length) * (idx + 1);
                        return (
                          <Path
                            key={`${station.id}-${idx}`}
                            d={describeArcPath(
                              station.x,
                              station.y,
                              multiLineRadius,
                              startDeg,
                              endDeg
                            )}
                            fill="none"
                            stroke={lineColor}
                            strokeWidth={3.2}
                          />
                        );
                      })}

                    <Circle
                      cx={station.x}
                      cy={station.y}
                      r={baseRadius}
                      fill={isVisited ? primaryColor : '#FFFFFF'}
                      stroke={isSelected ? '#0F172A' : isVisited ? '#FFFFFF' : '#111827'}
                      strokeWidth={isSelected ? 3 : 2.2}
                    />

                    {isMountainStation && (
                      <SvgText
                        x={labelX}
                        y={labelY}
                        fontSize={12}
                        fontWeight="700"
                        fontFamily={APP_FONT_FAMILY}
                        fill="#111827"
                        textAnchor="start"
                        transform={`rotate(${labelAngle}, ${labelX}, ${labelY})`}
                      >
                        {station.name}
                      </SvgText>
                    )}

                    <Circle
                      cx={station.x}
                      cy={station.y}
                      r={22}
                      fill="transparent"
                      onPress={() => openStationModal(station)}
                    />
                  </G>
                );
              })}
            </Svg>
          </Animated.View>
        </View>

        {/* --- RANDOM STATION POP-UP --- */}
        <Modal
          visible={!!randomPickStation}
          transparent
          animationType="fade"
          onRequestClose={() => setRandomPickStation(null)}
        >
          <View style={styles.popupBackdrop}>
            {randomPickStation && (
              <View style={styles.popupCard}>
                <Text style={styles.popupEyebrow}>NEXT SCHNITZEL STOP</Text>
                <Text style={styles.popupStationName}>{randomPickStation.name}</Text>

                <View style={styles.popupLineList}>
                  {randomPickStation.lines.map((code) => {
                    const meta = LINE_BY_CODE[code] || {
                      code,
                      name: code,
                      color: '#334155',
                    };
                    return (
                      <View key={code} style={styles.popupLineItem}>
                        <View
                          style={[
                            styles.lineBadge,
                            { backgroundColor: meta.color },
                          ]}
                        >
                          <Text style={styles.lineBadgeText}>{meta.code}</Text>
                        </View>
                        <Text style={styles.popupLineName}>{meta.name}</Text>
                      </View>
                    );
                  })}
                </View>

                <Text style={styles.popupVisitMeta}>
                  {(logCountsByStation[randomPickStation.id] || 0) === 0
                    ? 'Unvisited station'
                    : `Visited ${logCountsByStation[randomPickStation.id]} ${
                        logCountsByStation[randomPickStation.id] === 1
                          ? 'time'
                          : 'times'
                      } so far`}
                </Text>

                <View style={styles.popupActions}>
                  <Pressable
                    style={styles.popupRerollBtn}
                    onPress={handlePickRandomStation}
                  >
                    <Text style={styles.popupRerollBtnText}>🎲 Re-roll</Text>
                  </Pressable>

                  <Pressable
                    style={styles.popupLogBtn}
                    onPress={() => {
                      const target = randomPickStation;
                      setRandomPickStation(null);
                      openStationModal(target);
                    }}
                  >
                    <Text style={styles.popupLogBtnText}>Log Visit</Text>
                  </Pressable>

                  <Pressable
                    style={styles.popupCloseBtn}
                    onPress={() => setRandomPickStation(null)}
                  >
                    <Text style={styles.popupCloseBtnText}>Close</Text>
                  </Pressable>
                </View>
              </View>
            )}
          </View>
        </Modal>

        {/* --- STATISTICS MODAL --- */}
        <Modal
          visible={statsVisible}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => {
            resetStatsDrilldown();
            setStatsVisible(false);
          }}
        >
          <SafeAreaView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              {statsDrilldown ? (
                <Pressable
                  style={styles.backBtn}
                  onPress={resetStatsDrilldown}
                >
                  <Text style={styles.backBtnText}>← Stats</Text>
                </Pressable>
              ) : null}

              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>
                  {statsDrilldown === 'ranked'
                    ? rankedSortOrder === 'desc'
                      ? 'Highest to Lowest'
                      : 'Lowest to Highest'
                    : statsDrilldown === 'stations-alpha'
                    ? 'All Stations (A–Z)'
                    : statsDrilldown === 'visit-counts'
                    ? visitSortOrder === 'desc'
                      ? 'Most Visited Stations'
                      : 'Least Visited Stations'
                    : statsDrilldown === 'line-detail' && activeLineDetail
                    ? `${activeLineDetail.code} • ${activeLineDetail.name}`
                    : 'Schnitzel Stats'}
                </Text>
                <Text style={styles.modalLines}>
                  {statsDrilldown === 'ranked'
                    ? `${sortedLogsList.length} ranked ${
                        sortedLogsList.length === 1 ? 'schnitzel' : 'schnitzels'
                      }`
                    : statsDrilldown === 'stations-alpha'
                    ? `${statsSummary.visitedCount} of ${statsSummary.totalStations} stations visited`
                    : statsDrilldown === 'visit-counts'
                    ? `${statsSummary.totalStations} stations sorted by visit count`
                    : statsDrilldown === 'line-detail' && activeLineDetail
                    ? `${activeLineDetail.doneCount} of ${activeLineDetail.totalCount} stations done (${activeLineDetail.pct}%)`
                    : `${statsSummary.totalLogs} total logged visits across ${statsSummary.totalStations} accessible stations`}
                </Text>
              </View>

              <Pressable
                style={styles.closeBtn}
                onPress={() => {
                  resetStatsDrilldown();
                  setStatsVisible(false);
                }}
              >
                <Text style={styles.closeBtnText}>Done</Text>
              </Pressable>
            </View>

            {/* 1. RANKED SCHNITZELS VIEW */}
            {statsDrilldown === 'ranked' && (
              <ScrollView contentContainerStyle={styles.modalBody}>
                <View style={styles.sortToggleRow}>
                  <Pressable
                    style={[
                      styles.sortToggleBtn,
                      rankedSortOrder === 'desc' && styles.sortToggleBtnActive,
                    ]}
                    onPress={() => setRankedSortOrder('desc')}
                  >
                    <Text
                      style={[
                        styles.sortToggleBtnText,
                        rankedSortOrder === 'desc' && styles.sortToggleBtnTextActive,
                      ]}
                    >
                      Highest → Lowest
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[
                      styles.sortToggleBtn,
                      rankedSortOrder === 'asc' && styles.sortToggleBtnActive,
                    ]}
                    onPress={() => setRankedSortOrder('asc')}
                  >
                    <Text
                      style={[
                        styles.sortToggleBtnText,
                        rankedSortOrder === 'asc' && styles.sortToggleBtnTextActive,
                      ]}
                    >
                      Lowest → Highest
                    </Text>
                  </Pressable>
                </View>

                {sortedLogsList.length === 0 ? (
                  <Text style={styles.emptyText}>No schnitzel ratings logged yet.</Text>
                ) : (
                  sortedLogsList.map((log, idx) => {
                    const stName =
                      STATION_BY_ID[log.station_id]?.name || log.station_id;
                    return (
                      <View key={log.id} style={styles.logCard}>
                        <View style={styles.logTopRow}>
                          <Text style={styles.rankNumber}>#{idx + 1}</Text>
                          <Text style={styles.logRestaurant}>
                            {log.restaurant_name}
                          </Text>
                          <View style={styles.ratingBadge}>
                            <Text style={styles.ratingBadgeText}>
                              {log.rating} / 10
                            </Text>
                          </View>
                        </View>

                        <Text style={styles.rankedStationLabel}>
                          Station: {stName}
                        </Text>

                        {log.address ? (
                          <Text style={styles.logAddress}>📍 {log.address}</Text>
                        ) : null}

                        {(typeof log.easily_accessible === 'boolean' ||
                          typeof log.accessible_toilet === 'boolean') && (
                          <View style={styles.accessBadgeRow}>
                            {typeof log.easily_accessible === 'boolean' && (
                              <View
                                style={[
                                  styles.accessBadge,
                                  log.easily_accessible
                                    ? styles.accessBadgeYes
                                    : styles.accessBadgeNo,
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.accessBadgeText,
                                    log.easily_accessible
                                      ? styles.accessBadgeTextYes
                                      : styles.accessBadgeTextNo,
                                  ]}
                                >
                                  Easily Accessible:{' '}
                                  {log.easily_accessible ? 'Yes' : 'No'}
                                </Text>
                              </View>
                            )}

                            {typeof log.accessible_toilet === 'boolean' && (
                              <View
                                style={[
                                  styles.accessBadge,
                                  log.accessible_toilet
                                    ? styles.accessBadgeYes
                                    : styles.accessBadgeNo,
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.accessBadgeText,
                                    log.accessible_toilet
                                      ? styles.accessBadgeTextYes
                                      : styles.accessBadgeTextNo,
                                  ]}
                                >
                                  Accessible Toilet:{' '}
                                  {log.accessible_toilet ? 'Yes' : 'No'}
                                </Text>
                              </View>
                            )}
                          </View>
                        )}

                        {log.notes ? (
                          <Text style={styles.logNotes}>{log.notes}</Text>
                        ) : null}

                        <View style={styles.logFooterRow}>
                          <Text style={styles.logDate}>
                            {new Date(log.created_at).toLocaleDateString('en-AU')}
                          </Text>
                        </View>
                      </View>
                    );
                  })
                )}
              </ScrollView>
            )}

            {/* 2. ALL STATIONS ALPHABETICAL VIEW */}
            {statsDrilldown === 'stations-alpha' && (
              <ScrollView contentContainerStyle={styles.modalBody}>
                {alphabeticalStations.map((st) => (
                  <Pressable
                    key={st.id}
                    style={styles.directoryCard}
                    onPress={() => {
                      resetStatsDrilldown();
                      setStatsVisible(false);
                      openStationModal(st);
                    }}
                  >
                    <View style={styles.directoryTopRow}>
                      <Text style={styles.directoryStationName}>{st.name}</Text>
                      <View
                        style={[
                          styles.statusPill,
                          st.visited
                            ? styles.statusPillVisited
                            : styles.statusPillUnvisited,
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusPillText,
                            st.visited
                              ? styles.statusPillTextVisited
                              : styles.statusPillTextUnvisited,
                          ]}
                        >
                          {st.visited
                            ? `Visited (${st.visitCount})`
                            : 'Not Visited'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.directoryLineBadges}>
                      {st.lines.map((code) => {
                        const meta = LINE_BY_CODE[code] || {
                          code,
                          color: '#334155',
                        };
                        return (
                          <View
                            key={code}
                            style={[
                              styles.miniLineBadge,
                              { backgroundColor: meta.color },
                            ]}
                          >
                            <Text style={styles.miniLineBadgeText}>{meta.code}</Text>
                          </View>
                        );
                      })}
                    </View>
                  </Pressable>
                ))}
              </ScrollView>
            )}

            {/* 3. MOST / LEAST VISITED STATIONS VIEW */}
            {statsDrilldown === 'visit-counts' && (
              <ScrollView contentContainerStyle={styles.modalBody}>
                <View style={styles.sortToggleRow}>
                  <Pressable
                    style={[
                      styles.sortToggleBtn,
                      visitSortOrder === 'desc' && styles.sortToggleBtnActive,
                    ]}
                    onPress={() => setVisitSortOrder('desc')}
                  >
                    <Text
                      style={[
                        styles.sortToggleBtnText,
                        visitSortOrder === 'desc' && styles.sortToggleBtnTextActive,
                      ]}
                    >
                      Most Visited First
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[
                      styles.sortToggleBtn,
                      visitSortOrder === 'asc' && styles.sortToggleBtnActive,
                    ]}
                    onPress={() => setVisitSortOrder('asc')}
                  >
                    <Text
                      style={[
                        styles.sortToggleBtnText,
                        visitSortOrder === 'asc' && styles.sortToggleBtnTextActive,
                      ]}
                    >
                      Least Visited First
                    </Text>
                  </Pressable>
                </View>

                {sortedStationsByVisits.map((st, idx) => (
                  <Pressable
                    key={st.id}
                    style={styles.directoryCard}
                    onPress={() => {
                      resetStatsDrilldown();
                      setStatsVisible(false);
                      openStationModal(st);
                    }}
                  >
                    <View style={styles.directoryTopRow}>
                      <Text style={styles.rankNumber}>#{idx + 1}</Text>
                      <Text style={styles.directoryStationName}>{st.name}</Text>
                      <View style={styles.visitCountBadge}>
                        <Text style={styles.visitCountBadgeText}>
                          {st.visitCount}{' '}
                          {st.visitCount === 1 ? 'visit' : 'visits'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.directoryLineBadges}>
                      {st.lines.map((code) => {
                        const meta = LINE_BY_CODE[code] || {
                          code,
                          color: '#334155',
                        };
                        return (
                          <View
                            key={code}
                            style={[
                              styles.miniLineBadge,
                              { backgroundColor: meta.color },
                            ]}
                          >
                            <Text style={styles.miniLineBadgeText}>{meta.code}</Text>
                          </View>
                        );
                      })}
                    </View>
                  </Pressable>
                ))}
              </ScrollView>
            )}

            {/* 4. ISOLATED LINE COMPLETION VIEW */}
            {statsDrilldown === 'line-detail' && activeLineDetail && (
              <ScrollView contentContainerStyle={styles.modalBody}>
                <View style={styles.statCard}>
                  <Text style={styles.summaryLabel}>LINE COMPLETION</Text>
                  <Text style={styles.statBigValue}>
                    {activeLineDetail.doneCount} / {activeLineDetail.totalCount} Stations Done ({activeLineDetail.pct}%)
                  </Text>
                  <View style={[styles.gaugeTrack, { marginTop: 10 }]}>
                    <View
                      style={[
                        styles.gaugeFill,
                        {
                          width: `${activeLineDetail.pct}%`,
                          backgroundColor: activeLineDetail.color,
                        },
                      ]}
                    />
                  </View>
                </View>

                {renderIsolatedLineSchematic(activeLineDetail)}

                <Text style={styles.sectionTitle}>
                  Stations on {activeLineDetail.code}
                </Text>

                {activeLineDetail.stations.map((st) => (
                  <Pressable
                    key={st.id}
                    style={styles.directoryCard}
                    onPress={() => {
                      resetStatsDrilldown();
                      setStatsVisible(false);
                      openStationModal(st);
                    }}
                  >
                    <View style={styles.directoryTopRow}>
                      <View
                        style={[
                          styles.doneIndicatorDot,
                          st.done
                            ? { backgroundColor: activeLineDetail.color }
                            : styles.undoneIndicatorDot,
                        ]}
                      />
                      <Text style={styles.directoryStationName}>{st.name}</Text>
                      <View
                        style={[
                          styles.statusPill,
                          st.done
                            ? styles.statusPillVisited
                            : styles.statusPillUnvisited,
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusPillText,
                            st.done
                              ? styles.statusPillTextVisited
                              : styles.statusPillTextUnvisited,
                          ]}
                        >
                          {st.done ? `Done (${st.visitCount})` : 'To Do'}
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                ))}
              </ScrollView>
            )}

            {/* 5. MAIN STATS OVERVIEW */}
            {!statsDrilldown && (
              <ScrollView contentContainerStyle={styles.modalBody}>
                <View style={styles.statCard}>
                  <Text style={styles.summaryLabel}>DATE STARTED</Text>
                  <Text style={styles.statBigValue}>
                    {statsSummary.dateStartedLabel || 'Not started yet'}
                  </Text>
                  <Text style={styles.statSubText}>
                    {statsSummary.dateStartedLabel
                      ? 'Date of your very first schnitzel log'
                      : 'Log your first schnitzel to record your start date'}
                  </Text>
                </View>

                <Pressable
                  style={[styles.statCard, styles.clickableStatCard]}
                  onPress={() => setStatsDrilldown('stations-alpha')}
                >
                  <View style={styles.statCardHeaderRow}>
                    <Text style={styles.summaryLabel}>STATIONS VISITED</Text>
                    <Text style={styles.tapHintText}>All Stations A–Z →</Text>
                  </View>
                  <Text style={styles.statBigValue}>
                    {statsSummary.visitedCount} / {statsSummary.totalStations}
                  </Text>
                  <Text style={styles.statSubText}>
                    {statsSummary.totalStations - statsSummary.visitedCount} accessible stations still to explore
                  </Text>
                </Pressable>

                <Pressable
                  style={[styles.statCard, styles.clickableStatCard]}
                  onPress={() => {
                    setVisitSortOrder('desc');
                    setStatsDrilldown('visit-counts');
                  }}
                >
                  <View style={styles.statCardHeaderRow}>
                    <Text style={styles.summaryLabel}>MOST VISITED STATION</Text>
                    <Text style={styles.tapHintText}>Most / Least →</Text>
                  </View>
                  {statsSummary.topStations.length > 0 ? (
                    <>
                      <Text style={styles.statBigValue}>
                        {statsSummary.topStations.join(', ')}
                      </Text>
                      <Text style={styles.statSubText}>
                        {statsSummary.maxVisits}{' '}
                        {statsSummary.maxVisits === 1 ? 'visit' : 'visits'}
                      </Text>
                    </>
                  ) : (
                    <Text style={styles.emptyText}>No station visits logged yet.</Text>
                  )}
                </Pressable>

                <Pressable
                  style={[styles.statCard, styles.clickableStatCard]}
                  disabled={!statsSummary.highestLog}
                  onPress={() => {
                    setRankedSortOrder('desc');
                    setStatsDrilldown('ranked');
                  }}
                >
                  <View style={styles.statCardHeaderRow}>
                    <Text style={styles.summaryLabel}>HIGHEST RANKED SCHNITZEL</Text>
                    {statsSummary.highestLog ? (
                      <Text style={styles.tapHintText}>Rankings →</Text>
                    ) : null}
                  </View>
                  {statsSummary.highestLog ? (
                    <>
                      <Text style={styles.statBigValue}>
                        {statsSummary.highestLog.restaurant_name} ({statsSummary.highestLog.rating} / 10)
                      </Text>
                      <Text style={styles.statSubText}>
                        Station: {statsSummary.highestStationName}
                      </Text>
                    </>
                  ) : (
                    <Text style={styles.emptyText}>No schnitzel ratings logged yet.</Text>
                  )}
                </Pressable>

                {/* --- LINE COMPLETION & AVERAGE PER LINE --- */}
                <View style={styles.statCard}>
                  <Text style={styles.summaryLabel}>
                    LINE COMPLETION & LINE AVERAGES (TAP LINE TO ISOLATE)
                  </Text>
                  <View style={{ marginTop: 12, gap: 14 }}>
                    {statsSummary.lineStats.map((line) => (
                      <Pressable
                        key={line.code}
                        style={styles.lineRow}
                        onPress={() => {
                          setSelectedLineCode(line.code);
                          setStatsDrilldown('line-detail');
                        }}
                      >
                        <View style={styles.lineTopRow}>
                          <View style={styles.lineTitleGroup}>
                            <View
                              style={[
                                styles.lineBadge,
                                { backgroundColor: line.color },
                              ]}
                            >
                              <Text style={styles.lineBadgeText}>{line.code}</Text>
                            </View>
                            <Text style={styles.lineName} numberOfLines={1}>
                              {line.name}
                            </Text>
                          </View>
                          <Text style={styles.lineAvgText}>
                            {line.avgRating ? `Avg ${line.avgRating}/10` : 'No logs'}
                          </Text>
                        </View>

                        <View style={styles.gaugeTrack}>
                          <View
                            style={[
                              styles.gaugeFill,
                              {
                                width: `${line.pct}%`,
                                backgroundColor: line.color,
                              },
                            ]}
                          />
                        </View>

                        <View style={styles.lineBottomRow}>
                          <Text style={styles.lineCountText}>
                            {line.visited} / {line.total} stations ({line.pct}%)
                          </Text>
                          <Text style={styles.lineTapText}>Inspect line →</Text>
                        </View>
                      </Pressable>
                    ))}
                  </View>
                </View>
              </ScrollView>
            )}
          </SafeAreaView>
        </Modal>

        {/* --- STATION DETAIL MODAL --- */}
        <Modal
          visible={!!selectedStation}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={closeStationModal}
        >
          {selectedStation && (
            <SafeAreaView style={styles.modalContainer}>
              <View style={styles.modalHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>{selectedStation.name}</Text>
                  <Text style={styles.modalLines}>
                    Lines: {selectedStation.lines.join(' • ')}
                  </Text>
                </View>
                <Pressable
                  style={styles.closeBtn}
                  onPress={closeStationModal}
                >
                  <Text style={styles.closeBtnText}>Done</Text>
                </Pressable>
              </View>

              <ScrollView contentContainerStyle={styles.modalBody}>
                <View style={styles.summaryCard}>
                  <View>
                    <Text style={styles.summaryLabel}>AVERAGE RATING</Text>
                    <Text style={styles.summaryValue}>
                      {stationAverage ? `${stationAverage} / 10` : 'No logs yet'}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.summaryLabel}>TOTAL LOGS</Text>
                    <Text style={styles.summaryValue}>{stationLogs.length}</Text>
                  </View>
                </View>

                <View style={styles.formCard}>
                  <Text style={styles.sectionTitle}>
                    {editingLogId ? 'Edit Schnitzel Log' : 'Add Schnitzel Log'}
                  </Text>

                  <Text style={styles.inputLabel}>Restaurant / Pub Name</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Penrith RSL, Bavarian, local pub"
                    value={restaurantName}
                    onChangeText={setRestaurantName}
                  />

                  <View style={styles.addressLabelRow}>
                    <Text style={[styles.inputLabel, { marginBottom: 0 }]}>
                      Address (optional)
                    </Text>
                    <Pressable
                      style={styles.locationBtn}
                      onPress={handleUseCurrentLocation}
                      disabled={fetchingLocation}
                    >
                      <Text style={styles.locationBtnText}>
                        {fetchingLocation
                          ? 'Locating...'
                          : '📍 Use Current Location'}
                      </Text>
                    </Pressable>
                  </View>
                  <TextInput
                    style={styles.input}
                    placeholder="Street address or tap Use Current Location"
                    value={address}
                    onChangeText={setAddress}
                  />

                  <Text style={styles.inputLabel}>Schnitzel Rating (0 – 10)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="8.5"
                    keyboardType="decimal-pad"
                    value={ratingText}
                    onChangeText={setRatingText}
                  />

                  <Text style={styles.inputLabel}>Easily Accessible?</Text>
                  <View style={styles.yesNoRow}>
                    <Pressable
                      style={[
                        styles.yesNoBtn,
                        easilyAccessible === true && styles.yesBtnActive,
                      ]}
                      onPress={() =>
                        setEasilyAccessible(easilyAccessible === true ? null : true)
                      }
                    >
                      <Text
                        style={[
                          styles.yesNoBtnText,
                          easilyAccessible === true && styles.yesBtnTextActive,
                        ]}
                      >
                        Yes
                      </Text>
                    </Pressable>

                    <Pressable
                      style={[
                        styles.yesNoBtn,
                        easilyAccessible === false && styles.noBtnActive,
                      ]}
                      onPress={() =>
                        setEasilyAccessible(
                          easilyAccessible === false ? null : false
                        )
                      }
                    >
                      <Text
                        style={[
                          styles.yesNoBtnText,
                          easilyAccessible === false && styles.noBtnTextActive,
                        ]}
                      >
                        No
                      </Text>
                    </Pressable>
                  </View>

                  <Text style={styles.inputLabel}>Accessible Toilet?</Text>
                  <View style={styles.yesNoRow}>
                    <Pressable
                      style={[
                        styles.yesNoBtn,
                        accessibleToilet === true && styles.yesBtnActive,
                      ]}
                      onPress={() =>
                        setAccessibleToilet(accessibleToilet === true ? null : true)
                      }
                    >
                      <Text
                        style={[
                          styles.yesNoBtnText,
                          accessibleToilet === true && styles.yesBtnTextActive,
                        ]}
                      >
                        Yes
                      </Text>
                    </Pressable>

                    <Pressable
                      style={[
                        styles.yesNoBtn,
                        accessibleToilet === false && styles.noBtnActive,
                      ]}
                      onPress={() =>
                        setAccessibleToilet(
                          accessibleToilet === false ? null : false
                        )
                      }
                    >
                      <Text
                        style={[
                          styles.yesNoBtnText,
                          accessibleToilet === false && styles.noBtnTextActive,
                        ]}
                      >
                        No
                      </Text>
                    </Pressable>
                  </View>

                  <Text style={styles.inputLabel}>Notes (optional)</Text>
                  <TextInput
                    style={[styles.input, styles.notesInput]}
                    placeholder="Crumbed crispiness, gravy, chips, or portion notes..."
                    value={notes}
                    onChangeText={setNotes}
                    multiline
                  />

                  <View style={styles.formActionRow}>
                    <Pressable
                      style={[
                        styles.submitBtn,
                        { flex: 1 },
                        saving && styles.submitBtnDisabled,
                      ]}
                      onPress={handleSaveLog}
                      disabled={saving}
                    >
                      <Text style={styles.submitBtnText}>
                        {saving
                          ? 'Saving to Supabase...'
                          : editingLogId
                          ? 'Update Schnitzel Log'
                          : 'Save Schnitzel Log'}
                      </Text>
                    </Pressable>

                    {editingLogId && (
                      <Pressable
                        style={styles.cancelEditBtn}
                        onPress={resetFormState}
                        disabled={saving}
                      >
                        <Text style={styles.cancelEditBtnText}>Cancel</Text>
                      </Pressable>
                    )}
                  </View>
                </View>

                <Text style={styles.sectionTitle}>
                  Logged Places ({stackedStationPlaces.length} • {stationLogs.length} visits)
                </Text>

                {stackedStationPlaces.length === 0 ? (
                  <Text style={styles.emptyText}>
                    No schnitzels logged at {selectedStation.name} yet. Add the first one above!
                  </Text>
                ) : (
                  stackedStationPlaces.map((place) => {
                    const isExpanded = !!expandedPlaceKeys[place.key];
                    return (
                      <View key={place.key} style={styles.logCard}>
                        <Pressable
                          onPress={() => togglePlaceStack(place.key)}
                        >
                          <View style={styles.logTopRow}>
                            <Text style={styles.logRestaurant}>
                              {place.restaurant_name}
                            </Text>
                            <View style={styles.ratingBadge}>
                              <Text style={styles.ratingBadgeText}>
                                {place.avgRating ? `${place.avgRating} / 10` : 'No rating'}
                              </Text>
                            </View>
                          </View>

                          {place.address ? (
                            <Text style={styles.logAddress}>📍 {place.address}</Text>
                          ) : null}

                          <View style={styles.stackMetaRow}>
                            <Text style={styles.stackVisitCount}>
                              {place.visitCount}{' '}
                              {place.visitCount === 1 ? 'visit' : 'visits'}
                            </Text>
                            <Text style={styles.stackExpandHint}>
                              {isExpanded ? 'Hide individual scores ▲' : 'Show individual scores ▼'}
                            </Text>
                          </View>
                        </Pressable>

                        {isExpanded && (
                          <View style={styles.expandedLogsContainer}>
                            {place.logs.map((log) => (
                              <View key={log.id} style={styles.nestedLogItem}>
                                <View style={styles.logTopRow}>
                                  <Text style={styles.nestedLogDate}>
                                    {new Date(log.created_at).toLocaleDateString('en-AU')}
                                  </Text>
                                  <View style={styles.nestedRatingPill}>
                                    <Text style={styles.nestedRatingPillText}>
                                      {log.rating} / 10
                                    </Text>
                                  </View>
                                </View>

                                {(typeof log.easily_accessible === 'boolean' ||
                                  typeof log.accessible_toilet === 'boolean') && (
                                  <View style={styles.accessBadgeRow}>
                                    {typeof log.easily_accessible === 'boolean' && (
                                      <View
                                        style={[
                                          styles.accessBadge,
                                          log.easily_accessible
                                            ? styles.accessBadgeYes
                                            : styles.accessBadgeNo,
                                        ]}
                                      >
                                        <Text
                                          style={[
                                            styles.accessBadgeText,
                                            log.easily_accessible
                                              ? styles.accessBadgeTextYes
                                              : styles.accessBadgeTextNo,
                                          ]}
                                        >
                                          Easily Accessible:{' '}
                                          {log.easily_accessible ? 'Yes' : 'No'}
                                        </Text>
                                      </View>
                                    )}

                                    {typeof log.accessible_toilet === 'boolean' && (
                                      <View
                                        style={[
                                          styles.accessBadge,
                                          log.accessible_toilet
                                            ? styles.accessBadgeYes
                                            : styles.accessBadgeNo,
                                        ]}
                                      >
                                        <Text
                                          style={[
                                            styles.accessBadgeText,
                                            log.accessible_toilet
                                              ? styles.accessBadgeTextYes
                                              : styles.accessBadgeTextNo,
                                          ]}
                                        >
                                          Accessible Toilet:{' '}
                                          {log.accessible_toilet ? 'Yes' : 'No'}
                                        </Text>
                                      </View>
                                    )}
                                  </View>
                                )}

                                {log.notes ? (
                                  <Text style={styles.logNotes}>{log.notes}</Text>
                                ) : null}

                                <View style={styles.nestedLogFooter}>
                                  <View style={styles.logActions}>
                                    <Pressable
                                      style={styles.editBtn}
                                      onPress={() => handleStartEditLog(log)}
                                      disabled={saving}
                                    >
                                      <Text style={styles.editBtnText}>Edit</Text>
                                    </Pressable>
                                    <Pressable
                                      style={styles.deleteBtn}
                                      onPress={() => handleDeleteLog(log)}
                                      disabled={saving}
                                    >
                                      <Text style={styles.deleteBtnText}>Delete</Text>
                                    </Pressable>
                                  </View>
                                </View>
                              </View>
                            ))}
                          </View>
                        )}
                      </View>
                    );
                  })
                )}
              </ScrollView>
            </SafeAreaView>
          )}
        </Modal>
      </SafeAreaView>

      {/* --- FULL-SCREEN TAP-THROUGH WELCOME IMAGE --- */}
      {showWelcome && (
        <Pressable
          style={styles.welcomeOverlay}
          onPress={() => setShowWelcome(false)}
        >
          <Image
            source={WELCOME_IMAGE_SOURCE}
            style={styles.welcomeImage}
            resizeMode="cover"
          />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  welcomeOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
    zIndex: 9999,
    elevation: 9999,
    backgroundColor: '#0F172A',
  },
  welcomeImage: {
    width: '100%',
    height: '100%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    zIndex: 10,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statsBtn: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
  },
  statsBtnText: {
    color: '#1E3A8A',
    fontSize: 12,
    fontWeight: '700',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  subtitle: {
    fontSize: 12,
    color: '#475569',
    marginTop: 2,
  },
  randomBtn: {
    backgroundColor: '#F59E0B',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  randomBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  gestureViewport: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  popupBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  popupCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 8,
  },
  popupEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    color: '#D97706',
    letterSpacing: 0.8,
  },
  popupStationName: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 4,
    marginBottom: 14,
  },
  popupLineList: {
    gap: 8,
    marginBottom: 14,
  },
  popupLineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  popupLineName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1E293B',
    flex: 1,
  },
  popupVisitMeta: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 18,
  },
  popupActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  popupRerollBtn: {
    flex: 1,
    backgroundColor: '#FEF3C7',
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  popupRerollBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#92400E',
  },
  popupLogBtn: {
    flex: 1,
    backgroundColor: '#005AA3',
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  popupLogBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  popupCloseBtn: {
    backgroundColor: '#E2E8F0',
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  popupCloseBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 8,
  },
  backBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#DBEAFE',
  },
  backBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E3A8A',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
  },
  modalLines: {
    fontSize: 13,
    color: '#475569',
    marginTop: 2,
  },
  closeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
  },
  closeBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  modalBody: {
    padding: 16,
    paddingBottom: 40,
  },
  statCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },
  clickableStatCard: {
    borderColor: '#BFDBFE',
  },
  statCardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  tapHintText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#005AA3',
  },
  statBigValue: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 6,
  },
  statSubText: {
    fontSize: 14,
    color: '#475569',
    marginTop: 4,
  },
  sortToggleRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  sortToggleBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
  },
  sortToggleBtnActive: {
    backgroundColor: '#005AA3',
  },
  sortToggleBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  sortToggleBtnTextActive: {
    color: '#FFFFFF',
  },
  rankNumber: {
    fontSize: 15,
    fontWeight: '800',
    color: '#005AA3',
  },
  rankedStationLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
    marginTop: 4,
  },
  directoryCard: {
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 8,
  },
  directoryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  directoryStationName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1,
  },
  directoryLineBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  miniLineBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
  miniLineBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusPillVisited: {
    backgroundColor: '#DCFCE7',
  },
  statusPillUnvisited: {
    backgroundColor: '#F1F5F9',
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusPillTextVisited: {
    color: '#15803D',
  },
  statusPillTextUnvisited: {
    color: '#64748B',
  },
  visitCountBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  visitCountBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
  },
  schematicCard: {
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  schematicHint: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
  },
  doneIndicatorDot: {
    width: 12,
    height: 12,
    borderRadius: 999,
  },
  undoneIndicatorDot: {
    width: 12,
    height: 12,
    borderRadius: 999,
    borderWidth: 2.5,
    borderColor: '#94A3B8',
    backgroundColor: '#FFFFFF',
  },
  lineRow: {
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  lineTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
    gap: 8,
  },
  lineTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  lineBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    minWidth: 42,
    alignItems: 'center',
  },
  lineBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  lineName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
    flex: 1,
  },
  lineAvgText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  gaugeTrack: {
    height: 10,
    backgroundColor: '#E2E8F0',
    borderRadius: 999,
    overflow: 'hidden',
  },
  gaugeFill: {
    height: '100%',
    borderRadius: 999,
  },
  lineBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 5,
  },
  lineCountText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  lineTapText: {
    fontSize: 12,
    color: '#005AA3',
    fontWeight: '700',
  },
  summaryCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.6,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 4,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 10,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },
  addressLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
    gap: 8,
  },
  locationBtn: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 7,
  },
  locationBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E3A8A',
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 10 : 8,
    fontSize: 15,
    color: '#0F172A',
    marginBottom: 12,
  },
  yesNoRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  yesNoBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
  },
  yesBtnActive: {
    backgroundColor: '#DCFCE7',
    borderColor: '#16A34A',
  },
  noBtnActive: {
    backgroundColor: '#FEE2E2',
    borderColor: '#DC2626',
  },
  yesNoBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
  },
  yesBtnTextActive: {
    color: '#15803D',
  },
  noBtnTextActive: {
    color: '#B91C1C',
  },
  notesInput: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  formActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  submitBtn: {
    backgroundColor: '#005AA3',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  cancelEditBtn: {
    backgroundColor: '#E2E8F0',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelEditBtnText: {
    color: '#334155',
    fontSize: 14,
    fontWeight: '700',
  },
  emptyText: {
    fontSize: 14,
    color: '#64748B',
    fontStyle: 'italic',
    marginTop: 6,
  },
  logCard: {
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 10,
  },
  logTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  logRestaurant: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1,
  },
  ratingBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  ratingBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#92400E',
  },
  logAddress: {
    fontSize: 13,
    color: '#475569',
    marginTop: 6,
  },
  stackMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  stackVisitCount: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  stackExpandHint: {
    fontSize: 12,
    fontWeight: '700',
    color: '#005AA3',
  },
  expandedLogsContainer: {
    marginTop: 10,
    gap: 8,
  },
  nestedLogItem: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  nestedLogDate: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  nestedRatingPill: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  nestedRatingPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E3A8A',
  },
  nestedLogFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 8,
  },
  accessBadgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  accessBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  accessBadgeYes: {
    backgroundColor: '#DCFCE7',
  },
  accessBadgeNo: {
    backgroundColor: '#FEE2E2',
  },
  accessBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  accessBadgeTextYes: {
    color: '#15803D',
  },
  accessBadgeTextNo: {
    color: '#B91C1C',
  },
  logNotes: {
    fontSize: 14,
    color: '#334155',
    marginTop: 8,
    lineHeight: 20,
  },
  logFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    gap: 8,
  },
  logDate: {
    fontSize: 12,
    color: '#94A3B8',
  },
  logActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editBtn: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 7,
  },
  editBtnText: {
    color: '#1D4ED8',
    fontSize: 12,
    fontWeight: '700',
  },
  deleteBtn: {
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 7,
  },
  deleteBtnText: {
    color: '#B91C1C',
    fontSize: 12,
    fontWeight: '700',
  },
});