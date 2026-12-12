const gravity = 9.81;
const dryAirGasConstant = 287.05;
const gasConstantWater = 461.5;
const latentHeat = 2.5e6;
const dryAirHeatCapacity = 1004;
const epsilon = dryAirGasConstant / gasConstantWater;

export const dryAdiabaticRate = 1000 * gravity / dryAirHeatCapacity;

export function reducedGravity(deficitK: number) {
  return gravity * deficitK / 300;
}

export function squallLineState(deficitK: number, depthKm: number, shear: number) {
  const speed = Math.sqrt(2 * reducedGravity(deficitK) * depthKm * 1000);
  const ratio = speed / shear;
  // Saturating diagram angle shows the sign of the imbalance without assuming a tilt law.
  const tilt = Math.PI / 3 * (shear - speed) / (shear + speed);
  return {speed, ratio, tilt};
}

export function saturationPressure(temperatureC: number) {
  return 6.112 * Math.exp(latentHeat / gasConstantWater * (1 / 273.15 - 1 / (273.15 + temperatureC)));
}

export function saturatedLapseRate(temperatureC: number, pressureHpa: number) {
  const temperatureK = temperatureC + 273.15;
  const vaporPressure = saturationPressure(temperatureC);
  const mixingRatio = epsilon * vaporPressure / (pressureHpa - vaporPressure);
  return 1000 * gravity * (1 + latentHeat * mixingRatio / (dryAirGasConstant * temperatureK)) /
    (dryAirHeatCapacity + latentHeat ** 2 * epsilon * mixingRatio / (dryAirGasConstant * temperatureK ** 2));
}

export function saturatedAscent(temperatureC: number, pressureHpa: number) {
  const step = .05;
  const lapse = (temperature: number, height: number) => saturatedLapseRate(temperature, pressureHpa * Math.exp(-height / 8.2));
  const values = [temperatureC];
  for (let index = 0; index < 120; index++) {
    const height = index * step;
    const temperature = values[index];
    const halfStep = temperature - step / 2 * lapse(temperature, height);
    values.push(temperature - step * lapse(halfStep, height + step / 2));
  }
  return (height: number) => {
    const index = Math.min(values.length - 2, Math.floor(height / step));
    const fraction = height / step - index;
    const wetTemperature = values[index] + fraction * (values[index + 1] - values[index]);
    return {
      moist: wetTemperature,
      dry: temperatureC - dryAdiabaticRate * height,
      lapse: lapse(wetTemperature, height)
    };
  };
}

export function deformationGradient(rate: number, elapsedHours: number, normalAngle: number) {
  const strain = rate * 3.6 * elapsedHours;
  const x = Math.cos(normalAngle) * Math.exp(strain);
  const y = Math.sin(normalAngle) * Math.exp(-strain);
  return {factor: Math.hypot(x, y), angle: Math.atan2(y, x)};
}

export function dropFall(initialDiameter: number, humidityPercent: number, fallenKm: number) {
  // Constant illustrative evaporation coefficient and fall speed proportional to sqrt(diameter).
  const lossRate = .013 * (1 - humidityPercent / 100);
  const initialSpeed = 4 * Math.sqrt(initialDiameter);
  const pathLength = lossRate ? .8 * initialSpeed * initialDiameter ** 2 / lossRate / 1000 : null;
  const diameter = pathLength === null ? initialDiameter : initialDiameter * Math.max(0, 1 - fallenKm / pathLength) ** .4;
  return {diameter, pathLength, massFraction: (diameter / initialDiameter) ** 3};
}
