import React, { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';

const ImperativeMap = ({ rainfallSensors = [], drainageSensors = [], onSensorSelect }) => {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layersRef = useRef({ rainfall: [], drainage: [] });
  const pulseTimerRef = useRef(null);
  const hasFitOnceRef = useRef(false);

  const [LRef, setLRef] = useState(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const L = (await import('leaflet')).default;
        if (mounted) setLRef(L);
      } catch (e) {
        console.error('Failed to load Leaflet', e);
      }
    })();
    return () => { mounted = false; };
  }, []);

  // Initialize map when Leaflet available
  useEffect(() => {
    if (!mapRef.current) return;
    const ready = () => !!LRef && !mapInstanceRef.current;
    const init = () => {
      const L = LRef;
      // Center map on first rainfall or drainage sensor if available
      const first = (rainfallSensors && rainfallSensors[0]) || (drainageSensors && drainageSensors[0]) || { lat: 13.0, lng: 75.0 };
      mapInstanceRef.current = L.map(mapRef.current).setView([first.lat, first.lng], 16);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(mapInstanceRef.current);
    };
    if (ready()) init();
  }, [LRef]);

  // Update markers/overlays when data changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    const L = LRef;
    if (!map || !L) return;

    // Clear existing layers
    ['rainfall', 'drainage'].forEach(key => {
      layersRef.current[key].forEach(layer => map.removeLayer(layer));
      layersRef.current[key] = [];
    });

    // Rainfall markers
    rainfallSensors.forEach(sensor => {
      const color = sensor.status === 'critical' ? 'red' : sensor.status === 'warning' ? 'orange' : 'green';
      const marker = L.circleMarker([sensor.lat, sensor.lng], {
        radius: 8,
        color,
        fillColor: color,
        fillOpacity: 0.9,
        weight: 2
      }).addTo(map);
      marker.bindPopup(`<b>${sensor.name}</b><br/>Rain: ${sensor.intensity?.toFixed(1)} mm/h`);
      marker.on('click', () => onSensorSelect && onSensorSelect(sensor));
      layersRef.current.rainfall.push(marker);
    });

    // Drainage markers
    drainageSensors.forEach(sensor => {
      const color = sensor.waterLevel > 13 ? 'red' : sensor.waterLevel > 11 ? 'orange' : 'blue';
      const marker = L.circleMarker([sensor.lat, sensor.lng], {
        radius: 8,
        color,
        fillColor: color,
        fillOpacity: 0.9,
        weight: 2
      }).addTo(map);
      marker.bindPopup(`
        <b>${sensor.name}</b><br/>
        WL: ${sensor.waterLevel?.toFixed(1)} ft<br/>
        Flow: ${sensor.flowSpeed?.toFixed(1)} m/s<br/>
        P: ${sensor.pressure?.toFixed(1)} kPa
      `);
      marker.on('click', () => onSensorSelect && onSensorSelect(sensor));
      layersRef.current.drainage.push(marker);
    });

    // Fit to markers only once during initial load to avoid locking focus later
    if (!hasFitOnceRef.current) {
      const allLatLngs = [];
      layersRef.current.rainfall.forEach(m => allLatLngs.push(m.getLatLng()));
      layersRef.current.drainage.forEach(m => allLatLngs.push(m.getLatLng()));
      if (allLatLngs.length > 0) {
        const bounds = L.latLngBounds(allLatLngs);
        map.fitBounds(bounds.pad(0.15), { animate: false });
        if (map.getZoom() > 17) map.setZoom(17);
        hasFitOnceRef.current = true;
      }
    }

    // Start pulsing animation on markers (change opacity)
    if (pulseTimerRef.current) {
      clearInterval(pulseTimerRef.current);
      pulseTimerRef.current = null;
    }
    let toggle = false;
    pulseTimerRef.current = setInterval(() => {
      toggle = !toggle;
      const rainOpacity = toggle ? 1.0 : 0.6;
      const drainOpacity = toggle ? 1.0 : 0.7;
      layersRef.current.rainfall.forEach(m => m.setStyle && m.setStyle({ fillOpacity: rainOpacity, opacity: rainOpacity }));
      layersRef.current.drainage.forEach(m => m.setStyle && m.setStyle({ fillOpacity: drainOpacity, opacity: drainOpacity }));
    }, 600);
  }, [rainfallSensors, drainageSensors, onSensorSelect, LRef]);

  // Cleanup on unmount
  useEffect(() => () => { if (pulseTimerRef.current) clearInterval(pulseTimerRef.current); }, []);

  return (
    <div className="h-full w-full relative">
      <div ref={mapRef} style={{ height: '100%', width: '100%' }} />
    </div>
  );
};

export default ImperativeMap;


