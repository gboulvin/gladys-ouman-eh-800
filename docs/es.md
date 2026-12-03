# Ouman EH-800

Supervise y controle su regulador de calefacción Ouman EH-800 (regulador finlandés con curva de
calefacción) desde Gladys, íntegramente en su red local.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Ouman EH-800** y pulse **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** y rellene:

- **Dirección del regulador**: la dirección de su interfaz web, por ejemplo `http://192.168.1.100`.
- **Usuario** y **Contraseña**: la cuenta configurada en el regulador. Leer funciona sin ella, cambiar un ajuste la exige.
- **Intervalo de actualización**: frecuencia de lectura del regulador (mínimo un minuto).

**Probar la conexión** comprueba la dirección y las credenciales. El regulador solo usa HTTP sin cifrar:
no lo exponga a internet.

La integración detecta sola si el circuito 2 está instalado y si cada circuito tiene sonda de ambiente.
Lance una **búsqueda** tras cambiar la configuración del regulador para que los dispositivos la sigan.

## Dispositivos

- **Ouman EH-800**: la temperatura exterior.
- **Ouman EH-800 L1** (y **L2** si está instalado): temperatura y consigna de ida de agua, posición de la
  válvula y, con sonda de ambiente, la temperatura de la habitación y una **consigna de la habitación**
  ajustable (5 a 50 °C).

## Escenas y paneles

Disparadores:

- **Modo de presencia cambiado**: filtro por el nuevo modo; variables `mode` y `previous`.
- **Alarma del regulador**: se notificó una nueva alarma; variable `alarm`.

Acciones:

- **Establecer modo de presencia** (en casa, fuera, apagado).
- **Establecer modo de un circuito** (automático, descenso, gran descenso, nominal, espera, válvula manual).
- **Establecer consigna de la habitación** de un circuito con sonda de ambiente.
- **Leer el regulador ahora**: devuelve la temperatura exterior y el modo.

Widget **Estado de la calefacción**: temperaturas exterior, ida y habitación en directo, modos actuales y
dos botones para pasar de en casa a fuera.

## Límites

Esta primera versión cubre lo esencial: mediciones, consigna de la habitación, modos de presencia y de
circuito, alarmas. El ajuste de curvas de calefacción, el control del relé y los demás ajustes de circuito
de la integración de Home Assistant aún no están disponibles.
