import * as THREE from 'three';

const RAD_DEG = Math.PI / 180;

export type ConstellationHemisphere = 'north' | 'south' | 'equatorial';

export interface ConstellationStarDef {
  id: string;
  name?: string;
  raHours: number;
  decDeg: number;
  mag: number;
  color: number;
}

export interface ConstellationDef {
  id: string;
  name: string;
  shortLabel: string;
  hemisphere: ConstellationHemisphere;
  centerRaHours: number;
  centerDecDeg: number;
  stars: ConstellationStarDef[];
  lines: Array<[string, string]>;
}

/**
 * Curated real J2000 right-ascension / declination star & stick-figure catalog
 * covering prominent Northern and Southern celestial constellations.
 */
export const CONSTELLATIONS: ConstellationDef[] = [
  // ================= NORTHERN CELESTIAL HEMISPHERE =================
  {
    id: 'umi',
    name: 'Ursa Minor (Little Dipper)',
    shortLabel: '✦ Little Dipper · Ursa Minor (Polaris)',
    hemisphere: 'north',
    centerRaHours: 15.0,
    centerDecDeg: 78.0,
    stars: [
      { id: 'umi-polaris', name: 'Polaris', raHours: 2.530, decDeg: 89.264, mag: 1.98, color: 0xfff3d1 },
      { id: 'umi-yildun', raHours: 17.537, decDeg: 86.586, mag: 4.35, color: 0xe2efff },
      { id: 'umi-eps', raHours: 16.766, decDeg: 82.037, mag: 4.21, color: 0xffe9c2 },
      { id: 'umi-zeta', raHours: 15.734, decDeg: 77.794, mag: 4.29, color: 0xe6f1ff },
      { id: 'umi-eta', raHours: 16.292, decDeg: 75.755, mag: 4.95, color: 0xfff4de },
      { id: 'umi-pherkad', name: 'Pherkad', raHours: 15.345, decDeg: 71.834, mag: 3.00, color: 0xdfeeff },
      { id: 'umi-kochab', name: 'Kochab', raHours: 14.845, decDeg: 74.155, mag: 2.07, color: 0xffc88a },
    ],
    lines: [
      ['umi-polaris', 'umi-yildun'],
      ['umi-yildun', 'umi-eps'],
      ['umi-eps', 'umi-zeta'],
      ['umi-zeta', 'umi-kochab'],
      ['umi-kochab', 'umi-pherkad'],
      ['umi-pherkad', 'umi-eta'],
      ['umi-eta', 'umi-zeta'],
    ],
  },
  {
    id: 'uma',
    name: 'Ursa Major (Big Dipper)',
    shortLabel: '✦ Big Dipper · Ursa Major',
    hemisphere: 'north',
    centerRaHours: 12.1,
    centerDecDeg: 56.0,
    stars: [
      { id: 'uma-dubhe', name: 'Dubhe', raHours: 11.062, decDeg: 61.751, mag: 1.79, color: 0xffd199 },
      { id: 'uma-merak', name: 'Merak', raHours: 11.031, decDeg: 56.382, mag: 2.37, color: 0xe4f1ff },
      { id: 'uma-phecda', name: 'Phecda', raHours: 11.897, decDeg: 53.695, mag: 2.44, color: 0xe4f1ff },
      { id: 'uma-megrez', name: 'Megrez', raHours: 12.257, decDeg: 57.033, mag: 3.31, color: 0xe6f2ff },
      { id: 'uma-alioth', name: 'Alioth', raHours: 12.900, decDeg: 55.960, mag: 1.77, color: 0xe8f3ff },
      { id: 'uma-mizar', name: 'Mizar', raHours: 13.399, decDeg: 54.925, mag: 2.04, color: 0xe6f2ff },
      { id: 'uma-alkaid', name: 'Alkaid', raHours: 13.792, decDeg: 49.313, mag: 1.86, color: 0xcbe3ff },
    ],
    lines: [
      ['uma-dubhe', 'uma-merak'],
      ['uma-merak', 'uma-phecda'],
      ['uma-phecda', 'uma-megrez'],
      ['uma-megrez', 'uma-dubhe'],
      ['uma-megrez', 'uma-alioth'],
      ['uma-alioth', 'uma-mizar'],
      ['uma-mizar', 'uma-alkaid'],
    ],
  },
  {
    id: 'cas',
    name: 'Cassiopeia',
    shortLabel: '✦ Cassiopeia',
    hemisphere: 'north',
    centerRaHours: 1.1,
    centerDecDeg: 60.0,
    stars: [
      { id: 'cas-caph', name: 'Caph', raHours: 0.153, decDeg: 59.150, mag: 2.28, color: 0xfff3d8 },
      { id: 'cas-schedar', name: 'Schedar', raHours: 0.675, decDeg: 56.537, mag: 2.24, color: 0xffcb92 },
      { id: 'cas-gamma', raHours: 0.945, decDeg: 60.717, mag: 2.47, color: 0xc9e2ff },
      { id: 'cas-ruchbah', name: 'Ruchbah', raHours: 1.430, decDeg: 60.235, mag: 2.68, color: 0xe5f1ff },
      { id: 'cas-segin', raHours: 1.907, decDeg: 63.670, mag: 3.35, color: 0xd0e6ff },
    ],
    lines: [
      ['cas-caph', 'cas-schedar'],
      ['cas-schedar', 'cas-gamma'],
      ['cas-gamma', 'cas-ruchbah'],
      ['cas-ruchbah', 'cas-segin'],
    ],
  },
  {
    id: 'cyg',
    name: 'Cygnus',
    shortLabel: '✦ Cygnus',
    hemisphere: 'north',
    centerRaHours: 20.3,
    centerDecDeg: 40.0,
    stars: [
      { id: 'cyg-deneb', name: 'Deneb', raHours: 20.691, decDeg: 45.280, mag: 1.25, color: 0xeaf4ff },
      { id: 'cyg-sadr', name: 'Sadr', raHours: 20.370, decDeg: 40.257, mag: 2.23, color: 0xfff1d2 },
      { id: 'cyg-albireo', name: 'Albireo', raHours: 19.512, decDeg: 27.960, mag: 3.05, color: 0xffd093 },
      { id: 'cyg-gienah', raHours: 20.770, decDeg: 33.970, mag: 2.48, color: 0xffcf94 },
      { id: 'cyg-delta', raHours: 19.750, decDeg: 45.131, mag: 2.86, color: 0xddeeff },
    ],
    lines: [
      ['cyg-deneb', 'cyg-sadr'],
      ['cyg-sadr', 'cyg-albireo'],
      ['cyg-delta', 'cyg-sadr'],
      ['cyg-sadr', 'cyg-gienah'],
    ],
  },
  {
    id: 'lyr',
    name: 'Lyra',
    shortLabel: '✦ Lyra (Vega)',
    hemisphere: 'north',
    centerRaHours: 18.8,
    centerDecDeg: 36.5,
    stars: [
      { id: 'lyr-vega', name: 'Vega', raHours: 18.616, decDeg: 38.784, mag: 0.03, color: 0xd8ecff },
      { id: 'lyr-eps', raHours: 18.739, decDeg: 39.613, mag: 3.85, color: 0xe5f1ff },
      { id: 'lyr-zeta', raHours: 18.746, decDeg: 37.605, mag: 4.34, color: 0xe8f3ff },
      { id: 'lyr-sheliak', raHours: 18.835, decDeg: 33.363, mag: 3.52, color: 0xd4e8ff },
      { id: 'lyr-sulafat', raHours: 18.982, decDeg: 32.690, mag: 3.25, color: 0xd8ebff },
    ],
    lines: [
      ['lyr-vega', 'lyr-eps'],
      ['lyr-vega', 'lyr-zeta'],
      ['lyr-eps', 'lyr-zeta'],
      ['lyr-zeta', 'lyr-sheliak'],
      ['lyr-sheliak', 'lyr-sulafat'],
      ['lyr-sulafat', 'lyr-zeta'],
    ],
  },
  {
    id: 'dra',
    name: 'Draco',
    shortLabel: '✦ Draco',
    hemisphere: 'north',
    centerRaHours: 17.2,
    centerDecDeg: 61.0,
    stars: [
      { id: 'dra-eltanin', name: 'Eltanin', raHours: 17.943, decDeg: 51.489, mag: 2.24, color: 0xffbc7a },
      { id: 'dra-rastaban', raHours: 17.507, decDeg: 52.301, mag: 2.79, color: 0xffdfab },
      { id: 'dra-kuma', raHours: 17.537, decDeg: 55.184, mag: 4.86, color: 0xe8f3ff },
      { id: 'dra-khu', raHours: 17.146, decDeg: 65.715, mag: 3.17, color: 0xd4e8ff },
      { id: 'dra-altais', raHours: 19.209, decDeg: 67.662, mag: 3.07, color: 0xffe4bd },
      { id: 'dra-edasich', raHours: 15.415, decDeg: 58.966, mag: 3.29, color: 0xffd29a },
      { id: 'dra-thuban', name: 'Thuban', raHours: 14.073, decDeg: 64.376, mag: 3.67, color: 0xe6f2ff },
      { id: 'dra-giausar', raHours: 11.523, decDeg: 69.331, mag: 3.84, color: 0xffbd80 },
    ],
    lines: [
      ['dra-eltanin', 'dra-rastaban'],
      ['dra-rastaban', 'dra-kuma'],
      ['dra-kuma', 'dra-khu'],
      ['dra-khu', 'dra-altais'],
      ['dra-khu', 'dra-edasich'],
      ['dra-edasich', 'dra-thuban'],
      ['dra-thuban', 'dra-giausar'],
    ],
  },
  {
    id: 'tau',
    name: 'Taurus',
    shortLabel: '✦ Taurus',
    hemisphere: 'north',
    centerRaHours: 4.8,
    centerDecDeg: 18.0,
    stars: [
      { id: 'tau-aldebaran', name: 'Aldebaran', raHours: 4.599, decDeg: 16.509, mag: 0.87, color: 0xffb370 },
      { id: 'tau-elnath', name: 'Elnath', raHours: 5.438, decDeg: 28.607, mag: 1.65, color: 0xd4e9ff },
      { id: 'tau-zeta', raHours: 5.627, decDeg: 21.143, mag: 2.97, color: 0xcfe6ff },
      { id: 'tau-hyad1', raHours: 4.330, decDeg: 15.628, mag: 3.65, color: 0xffe3ba },
      { id: 'tau-hyad2', raHours: 4.477, decDeg: 15.871, mag: 3.40, color: 0xffe6c2 },
      { id: 'tau-alcyone', name: 'Pleiades', raHours: 3.791, decDeg: 24.105, mag: 2.85, color: 0xcbe5ff },
    ],
    lines: [
      ['tau-elnath', 'tau-hyad2'],
      ['tau-hyad2', 'tau-hyad1'],
      ['tau-hyad1', 'tau-aldebaran'],
      ['tau-aldebaran', 'tau-zeta'],
      ['tau-hyad1', 'tau-alcyone'],
    ],
  },
  {
    id: 'leo',
    name: 'Leo',
    shortLabel: '✦ Leo',
    hemisphere: 'north',
    centerRaHours: 10.6,
    centerDecDeg: 17.0,
    stars: [
      { id: 'leo-regulus', name: 'Regulus', raHours: 10.139, decDeg: 11.967, mag: 1.36, color: 0xd5eaff },
      { id: 'leo-eta', raHours: 10.122, decDeg: 16.763, mag: 3.48, color: 0xeaf4ff },
      { id: 'leo-algieba', name: 'Algieba', raHours: 10.333, decDeg: 19.841, mag: 2.01, color: 0xffd093 },
      { id: 'leo-adhaf', raHours: 10.278, decDeg: 23.417, mag: 3.44, color: 0xfff0d4 },
      { id: 'leo-zosma', raHours: 11.235, decDeg: 20.524, mag: 2.56, color: 0xe6f2ff },
      { id: 'leo-denebola', name: 'Denebola', raHours: 11.818, decDeg: 14.572, mag: 2.14, color: 0xe4f1ff },
      { id: 'leo-chertan', raHours: 11.237, decDeg: 15.429, mag: 3.33, color: 0xe6f2ff },
    ],
    lines: [
      ['leo-regulus', 'leo-eta'],
      ['leo-eta', 'leo-algieba'],
      ['leo-algieba', 'leo-adhaf'],
      ['leo-algieba', 'leo-zosma'],
      ['leo-zosma', 'leo-denebola'],
      ['leo-denebola', 'leo-chertan'],
      ['leo-chertan', 'leo-regulus'],
    ],
  },

  // ================= EQUATORIAL / BRIDGE =================
  {
    id: 'ori',
    name: 'Orion',
    shortLabel: '✦ Orion',
    hemisphere: 'equatorial',
    centerRaHours: 5.5,
    centerDecDeg: 1.0,
    stars: [
      { id: 'ori-betel', name: 'Betelgeuse', raHours: 5.919, decDeg: 7.407, mag: 0.45, color: 0xffa66b },
      { id: 'ori-bellatrix', name: 'Bellatrix', raHours: 5.419, decDeg: 6.350, mag: 1.64, color: 0xcbe3ff },
      { id: 'ori-mintaka', raHours: 5.533, decDeg: -0.299, mag: 2.25, color: 0xcce4ff },
      { id: 'ori-alnilam', name: 'Alnilam', raHours: 5.603, decDeg: -1.202, mag: 1.69, color: 0xcce4ff },
      { id: 'ori-alnitak', raHours: 5.679, decDeg: -1.943, mag: 1.74, color: 0xcce4ff },
      { id: 'ori-saiph', raHours: 5.796, decDeg: -9.670, mag: 2.07, color: 0xd0e7ff },
      { id: 'ori-rigel', name: 'Rigel', raHours: 5.242, decDeg: -8.202, mag: 0.18, color: 0xd0e8ff },
    ],
    lines: [
      ['ori-betel', 'ori-bellatrix'],
      ['ori-bellatrix', 'ori-mintaka'],
      ['ori-mintaka', 'ori-alnilam'],
      ['ori-alnilam', 'ori-alnitak'],
      ['ori-alnitak', 'ori-betel'],
      ['ori-mintaka', 'ori-rigel'],
      ['ori-alnitak', 'ori-saiph'],
      ['ori-rigel', 'ori-saiph'],
    ],
  },

  // ================= SOUTHERN CELESTIAL HEMISPHERE =================
  {
    id: 'cru',
    name: 'Crux (Southern Cross)',
    shortLabel: '✦ Southern Cross (Crux)',
    hemisphere: 'south',
    centerRaHours: 12.45,
    centerDecDeg: -60.0,
    stars: [
      { id: 'cru-acrux', name: 'Acrux', raHours: 12.443, decDeg: -63.099, mag: 0.77, color: 0xd8ecff },
      { id: 'cru-gacrux', name: 'Gacrux', raHours: 12.519, decDeg: -57.113, mag: 1.59, color: 0xffb37a },
      { id: 'cru-mimosa', name: 'Mimosa', raHours: 12.795, decDeg: -59.689, mag: 1.25, color: 0xd8ecff },
      { id: 'cru-imai', name: 'Imai', raHours: 12.252, decDeg: -58.749, mag: 2.79, color: 0xdceeff },
      { id: 'cru-ginan', name: 'Ginan', raHours: 12.356, decDeg: -60.401, mag: 3.59, color: 0xffcf99 },
    ],
    lines: [
      ['cru-acrux', 'cru-gacrux'],
      ['cru-mimosa', 'cru-imai'],
    ],
  },
  {
    id: 'cen',
    name: 'Centaurus',
    shortLabel: '✦ Centaurus (α & β Cen)',
    hemisphere: 'south',
    centerRaHours: 14.2,
    centerDecDeg: -52.0,
    stars: [
      { id: 'cen-alpha', name: 'α Centauri', raHours: 14.660, decDeg: -60.834, mag: -0.01, color: 0xffeec9 },
      { id: 'cen-hadar', name: 'Hadar', raHours: 14.064, decDeg: -60.373, mag: 0.61, color: 0xcbe4ff },
      { id: 'cen-menkent', name: 'Menkent', raHours: 14.111, decDeg: -36.370, mag: 2.06, color: 0xffd096 },
      { id: 'cen-muhlifain', raHours: 12.692, decDeg: -48.960, mag: 2.17, color: 0xe5f1ff },
      { id: 'cen-eps', raHours: 13.665, decDeg: -53.466, mag: 2.29, color: 0xd0e6ff },
      { id: 'cen-zeta', raHours: 13.926, decDeg: -47.288, mag: 2.55, color: 0xd0e6ff },
    ],
    lines: [
      ['cen-alpha', 'cen-hadar'],
      ['cen-hadar', 'cen-eps'],
      ['cen-eps', 'cen-zeta'],
      ['cen-zeta', 'cen-menkent'],
      ['cen-eps', 'cen-muhlifain'],
    ],
  },
  {
    id: 'car',
    name: 'Carina',
    shortLabel: '✦ Carina (Canopus)',
    hemisphere: 'south',
    centerRaHours: 8.6,
    centerDecDeg: -59.0,
    stars: [
      { id: 'car-canopus', name: 'Canopus', raHours: 6.399, decDeg: -52.696, mag: -0.72, color: 0xfff5de },
      { id: 'car-avior', name: 'Avior', raHours: 8.375, decDeg: -59.509, mag: 1.86, color: 0xffc68c },
      { id: 'car-aspidiske', raHours: 9.285, decDeg: -59.275, mag: 2.21, color: 0xfff1d2 },
      { id: 'car-miaplacidus', name: 'Miaplacidus', raHours: 9.220, decDeg: -69.717, mag: 1.67, color: 0xe6f2ff },
      { id: 'car-theta', raHours: 10.716, decDeg: -64.394, mag: 2.74, color: 0xcbe4ff },
    ],
    lines: [
      ['car-canopus', 'car-avior'],
      ['car-avior', 'car-aspidiske'],
      ['car-aspidiske', 'car-theta'],
      ['car-theta', 'car-miaplacidus'],
      ['car-miaplacidus', 'car-avior'],
    ],
  },
  {
    id: 'cma',
    name: 'Canis Major',
    shortLabel: '✦ Canis Major (Sirius)',
    hemisphere: 'south',
    centerRaHours: 6.9,
    centerDecDeg: -22.0,
    stars: [
      { id: 'cma-sirius', name: 'Sirius', raHours: 6.752, decDeg: -16.716, mag: -1.46, color: 0xdef0ff },
      { id: 'cma-mirzam', raHours: 6.378, decDeg: -17.956, mag: 1.98, color: 0xcde5ff },
      { id: 'cma-wezen', raHours: 7.140, decDeg: -26.393, mag: 1.83, color: 0xfff2d2 },
      { id: 'cma-adhara', name: 'Adhara', raHours: 6.977, decDeg: -28.972, mag: 1.50, color: 0xcde5ff },
      { id: 'cma-aludra', raHours: 7.401, decDeg: -29.303, mag: 2.45, color: 0xd4e9ff },
    ],
    lines: [
      ['cma-mirzam', 'cma-sirius'],
      ['cma-sirius', 'cma-wezen'],
      ['cma-wezen', 'cma-adhara'],
      ['cma-wezen', 'cma-aludra'],
    ],
  },
  {
    id: 'sco',
    name: 'Scorpius',
    shortLabel: '✦ Scorpius (Antares)',
    hemisphere: 'south',
    centerRaHours: 16.9,
    centerDecDeg: -33.0,
    stars: [
      { id: 'sco-graffias', raHours: 16.091, decDeg: -19.805, mag: 2.56, color: 0xcfe5ff },
      { id: 'sco-dschubba', raHours: 16.005, decDeg: -22.622, mag: 2.29, color: 0xcfe5ff },
      { id: 'sco-antares', name: 'Antares', raHours: 16.490, decDeg: -26.432, mag: 1.06, color: 0xff9b66 },
      { id: 'sco-eps', raHours: 16.836, decDeg: -34.293, mag: 2.29, color: 0xffcb90 },
      { id: 'sco-sargas', raHours: 17.622, decDeg: -42.998, mag: 1.86, color: 0xfff0d1 },
      { id: 'sco-shaula', name: 'Shaula', raHours: 17.560, decDeg: -37.104, mag: 1.62, color: 0xcde4ff },
    ],
    lines: [
      ['sco-graffias', 'sco-dschubba'],
      ['sco-dschubba', 'sco-antares'],
      ['sco-antares', 'sco-eps'],
      ['sco-eps', 'sco-sargas'],
      ['sco-sargas', 'sco-shaula'],
    ],
  },
  {
    id: 'tra',
    name: 'Triangulum Australe',
    shortLabel: '✦ Triangulum Australe',
    hemisphere: 'south',
    centerRaHours: 16.2,
    centerDecDeg: -66.5,
    stars: [
      { id: 'tra-atria', name: 'Atria', raHours: 16.811, decDeg: -69.028, mag: 1.91, color: 0xffc382 },
      { id: 'tra-beta', raHours: 15.919, decDeg: -63.431, mag: 2.83, color: 0xfff0d4 },
      { id: 'tra-gamma', raHours: 15.315, decDeg: -68.680, mag: 2.87, color: 0xe5f1ff },
    ],
    lines: [
      ['tra-atria', 'tra-beta'],
      ['tra-beta', 'tra-gamma'],
      ['tra-gamma', 'tra-atria'],
    ],
  },
  {
    id: 'pav',
    name: 'Pavo',
    shortLabel: '✦ Pavo (Peacock)',
    hemisphere: 'south',
    centerRaHours: 19.6,
    centerDecDeg: -64.0,
    stars: [
      { id: 'pav-peacock', name: 'Peacock', raHours: 20.427, decDeg: -56.735, mag: 1.94, color: 0xcde4ff },
      { id: 'pav-beta', raHours: 20.749, decDeg: -66.203, mag: 3.42, color: 0xe6f2ff },
      { id: 'pav-delta', raHours: 20.146, decDeg: -66.182, mag: 3.55, color: 0xffecc7 },
      { id: 'pav-eta', raHours: 17.765, decDeg: -64.724, mag: 3.61, color: 0xffcb92 },
    ],
    lines: [
      ['pav-peacock', 'pav-beta'],
      ['pav-beta', 'pav-delta'],
      ['pav-delta', 'pav-eta'],
    ],
  },
  {
    id: 'eri',
    name: 'Eridanus',
    shortLabel: '✦ Eridanus (Achernar)',
    hemisphere: 'south',
    centerRaHours: 2.9,
    centerDecDeg: -38.0,
    stars: [
      { id: 'eri-achernar', name: 'Achernar', raHours: 1.629, decDeg: -57.237, mag: 0.45, color: 0xc9e3ff },
      { id: 'eri-acamar', raHours: 2.971, decDeg: -40.305, mag: 2.88, color: 0xe5f2ff },
      { id: 'eri-zaurak', raHours: 3.967, decDeg: -13.509, mag: 2.97, color: 0xffbc7e },
      { id: 'eri-cursa', raHours: 5.131, decDeg: -5.086, mag: 2.78, color: 0xe6f2ff },
    ],
    lines: [
      ['eri-achernar', 'eri-acamar'],
      ['eri-acamar', 'eri-zaurak'],
      ['eri-zaurak', 'eri-cursa'],
    ],
  },
  {
    id: 'oct',
    name: 'Octans (South Celestial Pole)',
    shortLabel: '✦ Octans (South Pole)',
    hemisphere: 'south',
    centerRaHours: 21.2,
    centerDecDeg: -85.0,
    stars: [
      { id: 'oct-sigma', name: 'σ Octantis', raHours: 21.146, decDeg: -88.957, mag: 5.45, color: 0xe6f2ff },
      { id: 'oct-nu', raHours: 21.691, decDeg: -77.390, mag: 3.73, color: 0xffd299 },
      { id: 'oct-beta', raHours: 22.768, decDeg: -81.381, mag: 4.13, color: 0xfff0d4 },
    ],
    lines: [
      ['oct-sigma', 'oct-nu'],
      ['oct-nu', 'oct-beta'],
      ['oct-beta', 'oct-sigma'],
    ],
  },
];

export interface ConstellationAnchor {
  id: string;
  name: string;
  shortLabel: string;
  hemisphere: ConstellationHemisphere;
  localPos: THREE.Vector3;
}

export interface ConstellationSystem {
  group: THREE.Group;
  anchors: ConstellationAnchor[];
  setSiderealRotation: (simTimeMs: number) => void;
  setVisible: (vis: boolean) => void;
  dispose: () => void;
}

function raDecToVec3(raHours: number, decDeg: number, radius: number, target = new THREE.Vector3()): THREE.Vector3 {
  const raRad = raHours * 15 * RAD_DEG;
  const decRad = decDeg * RAD_DEG;
  const c = Math.cos(decRad);
  return target.set(
    radius * c * Math.sin(raRad),
    radius * Math.sin(decRad),
    radius * c * Math.cos(raRad)
  );
}

/**
 * Creates a soft circular glowing sprite texture for bright named constellation stars.
 */
function createStarDiscTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0.0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.28, 'rgba(255,255,255,0.92)');
    grad.addColorStop(0.62, 'rgba(186,230,253,0.35)');
    grad.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

const FEATURED_CONSTELLATION_IDS = new Set(['cru', 'ori', 'uma', 'umi']);

export function createConstellationSystem(radius = 1.46e7): ConstellationSystem {
  const group = new THREE.Group();
  const anchors: ConstellationAnchor[] = [];

  const starMap = new Map<string, THREE.Vector3>();
  const featuredPositions: number[] = [];
  const featuredColors: number[] = [];
  const brightPositions: number[] = [];
  const brightColors: number[] = [];
  const dimPositions: number[] = [];
  const dimColors: number[] = [];
  const linePositions: number[] = [];
  const lineColors: number[] = [];
  const featuredLinePositions: number[] = [];
  const featuredLineColors: number[] = [];

  const tmpColor = new THREE.Color();

  for (const con of CONSTELLATIONS) {
    const isFeatured = FEATURED_CONSTELLATION_IDS.has(con.id);
    const cPos = raDecToVec3(con.centerRaHours, con.centerDecDeg, radius);
    anchors.push({
      id: con.id,
      name: con.name,
      shortLabel: con.shortLabel,
      hemisphere: con.hemisphere,
      localPos: cPos,
    });

    for (const s of con.stars) {
      const p = raDecToVec3(s.raHours, s.decDeg, radius);
      starMap.set(s.id, p);
      tmpColor.setHex(s.color);
      if (isFeatured) {
        featuredPositions.push(p.x, p.y, p.z);
        featuredColors.push(tmpColor.r, tmpColor.g, tmpColor.b);
      }
      const isBright = s.mag <= 2.2;
      if (isBright) {
        brightPositions.push(p.x, p.y, p.z);
        brightColors.push(tmpColor.r, tmpColor.g, tmpColor.b);
      } else {
        dimPositions.push(p.x, p.y, p.z);
        dimColors.push(tmpColor.r, tmpColor.g, tmpColor.b);
      }
    }

    // Color-code stick lines: luminous cyan for North, bright mint for Equatorial, warm amber-gold for South
    const lineHex = isFeatured
      ? con.hemisphere === 'north'
        ? 0x7dd3fc
        : con.hemisphere === 'south'
          ? 0xfde047
          : 0x6ee7b7
      : con.hemisphere === 'north'
        ? 0x38bdf8
        : con.hemisphere === 'south'
          ? 0xf59e0b
          : 0x34d399;
    tmpColor.setHex(lineHex);

    const targetLinePos = isFeatured ? featuredLinePositions : linePositions;
    const targetLineCol = isFeatured ? featuredLineColors : lineColors;
    for (const [aId, bId] of con.lines) {
      const pa = starMap.get(aId);
      const pb = starMap.get(bId);
      if (!pa || !pb) continue;
      targetLinePos.push(pa.x, pa.y, pa.z, pb.x, pb.y, pb.z);
      targetLineCol.push(tmpColor.r, tmpColor.g, tmpColor.b, tmpColor.r, tmpColor.g, tmpColor.b);
    }
  }

  const starDiscTex = createStarDiscTexture();

  const featuredGeo = new THREE.BufferGeometry();
  featuredGeo.setAttribute('position', new THREE.Float32BufferAttribute(featuredPositions, 3));
  featuredGeo.setAttribute('color', new THREE.Float32BufferAttribute(featuredColors, 3));
  const featuredMat = new THREE.PointsMaterial({
    size: 13.5,
    sizeAttenuation: false,
    map: starDiscTex,
    vertexColors: true,
    transparent: true,
    opacity: 1.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const featuredStars = new THREE.Points(featuredGeo, featuredMat);

  const brightGeo = new THREE.BufferGeometry();
  brightGeo.setAttribute('position', new THREE.Float32BufferAttribute(brightPositions, 3));
  brightGeo.setAttribute('color', new THREE.Float32BufferAttribute(brightColors, 3));
  const brightMat = new THREE.PointsMaterial({
    size: 9.0,
    sizeAttenuation: false,
    map: starDiscTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.96,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const brightStars = new THREE.Points(brightGeo, brightMat);

  const dimGeo = new THREE.BufferGeometry();
  dimGeo.setAttribute('position', new THREE.Float32BufferAttribute(dimPositions, 3));
  dimGeo.setAttribute('color', new THREE.Float32BufferAttribute(dimColors, 3));
  const dimMat = new THREE.PointsMaterial({
    size: 5.5,
    sizeAttenuation: false,
    map: starDiscTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const dimStars = new THREE.Points(dimGeo, dimMat);

  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
  lineGeo.setAttribute('color', new THREE.Float32BufferAttribute(lineColors, 3));
  const lineMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const linesMesh = new THREE.LineSegments(lineGeo, lineMat);

  const featuredLineGeo = new THREE.BufferGeometry();
  featuredLineGeo.setAttribute('position', new THREE.Float32BufferAttribute(featuredLinePositions, 3));
  featuredLineGeo.setAttribute('color', new THREE.Float32BufferAttribute(featuredLineColors, 3));
  const featuredLineMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
  });
  const featuredLinesMesh = new THREE.LineSegments(featuredLineGeo, featuredLineMat);

  group.add(linesMesh, featuredLinesMesh, dimStars, brightStars, featuredStars);
  group.visible = false;

  return {
    group,
    anchors,
    setSiderealRotation(simTimeMs: number) {
      const d = (simTimeMs - Date.UTC(2000, 0, 1, 12)) / 864e5;
      const gmstDeg = 280.46061837 + 360.98564736629 * d;
      group.rotation.y = -gmstDeg * RAD_DEG;
    },
    setVisible(vis: boolean) {
      group.visible = vis;
    },
    dispose() {
      featuredGeo.dispose();
      featuredMat.dispose();
      brightGeo.dispose();
      brightMat.dispose();
      dimGeo.dispose();
      dimMat.dispose();
      lineGeo.dispose();
      lineMat.dispose();
      featuredLineGeo.dispose();
      featuredLineMat.dispose();
      starDiscTex.dispose();
    },
  };
}
