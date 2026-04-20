# Mejoras de la IA Defensiva

Este documento describe las mejoras implementadas en `defense.js` para crear una IA defensiva más realista y efectiva.

## Resumen de Mejoras

### 1. Parámetros de Configuración Ajustables

Se han agregado nuevos parámetros configurables que permiten ajustar el comportamiento defensivo:

**Man Coverage:**
- `manCoverageDistance`: Distancia de cobertura más estrecha (por defecto: 25px)
- `manReactionSpeed`: Velocidad de reacción a movimientos del receptor (por defecto: 0.18)
- `manAnticipationFactor`: Factor de anticipación en la ruta del receptor (por defecto: 0.4)
- `manClosingSpeed`: Multiplicador de velocidad al cerrar brechas (por defecto: 1.3)

**Zone Coverage:**
- `zoneRadiusBase`: Radio base de zona para CBs (por defecto: 120px)
- `zoneSafetyRadius`: Radio de zona para safeties (por defecto: 180px)
- `zoneReactionSpeed`: Velocidad de reacción en cobertura de zona (por defecto: 0.15)
- `zoneDepthAdjustment`: Ajuste de profundidad basado en rutas (por defecto: 0.6)
- `zoneLateralDrift`: Movimiento lateral hacia rutas cruzadas (por defecto: 0.3)

**Route Anticipation:**
- `routeAnticipationDistance`: Distancia para comenzar anticipación (por defecto: 80px)
- `routeJumpThreshold`: Umbral de confianza para "saltar" una ruta (por defecto: 0.7)
- `pursuitAngleOptimization`: Eficiencia del ángulo de intercepción (por defecto: 0.8)

### 2. Análisis Avanzado de Rutas

**Nueva función `analyzeRoute(receiver)`:**
- Detecta tipos de ruta: slant, out, in, curl, post, go, comeback, deep, short
- Identifica puntos de corte (break points) en las rutas
- Calcula profundidad y dirección de la ruta
- Proporciona información para mejor anticipación defensiva

**Tipos de rutas detectados:**
- `go`: Rutas verticales profundas
- `comeback`: Rutas que regresan hacia el QB
- `out`: Rutas hacia los lados
- `in`: Rutas hacia el centro
- `slant_out/slant_in`: Rutas rápidas diagonales
- `post`: Rutas profundas hacia el centro
- `curl`: Rutas con corte hacia atrás
- `deep`: Rutas profundas generales
- `short`: Rutas cortas

### 3. Cobertura Man Mejorada

**Cambios clave:**
- **Cobertura más estrecha**: Los CBs mantienen distancia más cercana a los receptores
- **Anticipación de rutas**: Uso de `calculatePursuitAngle()` para interceptar en lugar de perseguir
- **Reacción a cambios de dirección**: Velocidad ajustada basada en tipo de ruta
- **Leverage hacia el QB**: Posicionamiento que considera la ubicación del quarterback
- **Velocidad adaptativa**: Aceleración cuando el receptor se aleja

**Lógica anterior vs. nueva:**
```javascript
// ANTERIOR: Seguimiento básico
d.x += (target.x - d.x) * smooth;
d.y += (target.y - d.y) * smooth;

// NUEVA: Cobertura inteligente con anticipación
const targetPosition = calculatePursuitAngle(d, target, cfg);
// Aplicar movimiento con velocidad adaptativa y leverage
```

### 4. Cobertura Zone Mejorada

**Mejoras principales:**
- **Reconocimiento de zona**: Defensores identifican cuando receptores entran/salen de su zona
- **Scoring de amenazas**: Sistema de puntuación para priorizar amenazas múltiples
- **Ajustes de profundidad**: Movimiento vertical basado en tipos de ruta
- **Cobertura de rutas cruzadas**: Posicionamiento para contestar crossing routes
- **Límites de zona**: Previene abandono completo de responsabilidades de zona

**Sistema de scoring de amenazas:**
- Distancia al defensor
- Profundidad de la ruta
- Tipo de ruta (posts y deep routes = mayor amenaza)
- Posición relativa al QB
- Compatibilidad rol-ruta (CBs vs rutas out, Safeties vs rutas deep)

### 5. Asignaciones Defensivas Inteligentes

**Nueva función `assignDefensiveBehaviors()`:**
- **Análisis de amenazas**: Función `calculateReceiverThreat()` evalúa receptores
- **Matching posicional**: CBs para rutas exteriores, Safeties para amenazas profundas
- **Consideración de rutas**: Asignaciones basadas en tipos de ruta proyectados
- **Balanceo de cobertura**: Evita dejar receptores completamente descubiertos

**Factores de amenaza:**
- Profundidad de ruta (rutas profundas = mayor amenaza)
- Tipo de ruta (posts, go routes = alta prioridad)
- Posición en el campo (receptores exteriores)
- Tipo de jugador (WR > TE > RB)
- Distancia del QB

### 6. Ángulos de Persecución Optimizados

**Nueva función `calculatePursuitAngle()`:**
- Cálculo de puntos de intercepción en lugar de persecución directa
- Consideración de velocidades relativas (defensor vs receptor)
- Anticipación de break points en rutas
- Eficiencia en ángulos de aproximación

### 7. Funciones de Configuración y Debug

**Funciones de configuración:**
```javascript
setDefenseConfig(config)    // Aplicar configuración personalizada
getDefenseConfig()          // Obtener configuración actual
resetDefenseConfig()        // Resetear a valores por defecto
```

**Función de análisis:**
```javascript
analyzeCoverage(defenders, offensePlayers)
```
Proporciona análisis detallado de:
- Asignaciones de cobertura man
- Responsabilidades de zona
- Receptores descubiertos
- Brechas en la cobertura

## Uso

### Configuración Básica
```javascript
import { setDefenseConfig } from './defense.js';

// Cobertura más agresiva
setDefenseConfig({
  manCoverageDistance: 20,      // Más estrecha
  manReactionSpeed: 0.22,       // Más rápida
  zoneReactionSpeed: 0.18       // Más responsiva
});
```

### Configuración para Diferentes Estilos
```javascript
// Estilo agresivo (cobertura estrecha, reacciones rápidas)
setDefenseConfig({
  manCoverageDistance: 18,
  manReactionSpeed: 0.25,
  manClosingSpeed: 1.5,
  zoneReactionSpeed: 0.20
});

// Estilo conservador (zonas más grandes, cobertura segura)
setDefenseConfig({
  manCoverageDistance: 30,
  zoneSafetyRadius: 200,
  zoneDepthAdjustment: 0.8
});
```

### Debug y Análisis
```javascript
import { analyzeCoverage } from './defense.js';

// Durante la simulación
const analysis = analyzeCoverage(defenders, offensePlayers);
console.log('Receptores descubiertos:', analysis.uncoveredReceivers);
console.log('Cobertura man:', analysis.manCoverage);
```

## Beneficios de las Mejoras

1. **Cobertura más realista**: Los defensores ya no dejan receptores completamente abiertos
2. **Anticipación inteligente**: Defensores "leen" las rutas y se posicionan proactivamente
3. **Flexibilidad**: Parámetros ajustables permiten diferentes estilos defensivos
4. **Mejor asignación**: Matching inteligente entre defensores y amenazas ofensivas
5. **Mantenimiento de zona**: Defensores de zona no abandonan completamente sus responsabilidades
6. **Debug capabilities**: Herramientas para analizar y ajustar el rendimiento defensivo

## Notas Técnicas

- Todas las mejoras mantienen compatibilidad hacia atrás
- Los valores por defecto proporcionan un balance entre realismo y jugabilidad
- El sistema de configuración permite ajustes en tiempo real
- Las funciones de análisis facilitan el debugging y ajuste fino

Las mejoras transforman la IA defensiva de un sistema básico de "perseguir al más cercano" a un sistema inteligente que considera tipos de ruta, amenazas relativas, y responsabilidades posicionales, resultando en una experiencia de juego más realista y desafiante.