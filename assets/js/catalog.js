'use strict';
const groups=['All topics','Embedded C','Electronics','Combined systems'];
const levels=['Easy','Medium','Hard'];
const problems=[
['Phantom Press',1,'Debug',0,'GPIO'],
['The Floating Input',2,'Fix',0,'Pull-ups'],
['Status LED Driver',2,'Design',0,'LED'],
['Bit Mask Mix-up',1,'Fix',0,'Registers'],
['UART at Midnight',1,'Debug',1,'UART'],
['Read the Voltage Divider',2,'Research',0,'Sensors'],
['Timer Rollover',1,'Fix',1,'Timers'],
['A Noisy Temperature Probe',2,'Design',1,'RC filter'],
['PWM Fan Controller',1,'Design',1,'PWM'],
['Inside a Tactile Switch',2,'Research',1,'Reverse engineering'],
['Missing I²C Acknowledgment',1,'Debug',2,'I2C'],
['The Brownout Mystery',2,'Debug',2,'Power'],
['Decode a Rotary Encoder',3,'Research',1,'Reverse engineering'],
['Battery-Powered Data Logger',3,'Design',2,'Low power']
].map(([name,group,type,level,tag],i)=>({id:i+1,name,group,type,level,tag}));
