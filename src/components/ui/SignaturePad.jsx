import React, { useState, useRef } from 'react';
import { View, Text, TouchableOpacity, PanResponder, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Eraser } from 'lucide-react-native';
import { C } from '@/constants/appTheme';

const PAD_WIDTH = 300;
const PAD_HEIGHT = 110;

function buildSvgMarkup(paths) {
  if (!paths || paths.length === 0) return '';
  const pathTags = paths
    .map(
      (d) =>
        `<path d="${d}" fill="none" stroke="#111625" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />`
    )
    .join('');
  return `<svg viewBox="0 0 ${PAD_WIDTH} ${PAD_HEIGHT}" xmlns="http://www.w3.org/2000/svg">${pathTags}</svg>`;
}

export default function SignaturePad({
  label,
  value,
  onChange,
  onDrawingChange,
  error,
}) {
  const [paths, setPaths] = useState([]);
  const [activePath, setActivePath] = useState('');
  const [boxSize, setBoxSize] = useState({ width: PAD_WIDTH, height: PAD_HEIGHT });
  const currentPathRef = useRef('');
  const pathsRef = useRef([]);

  const scalePoint = (x, y) => {
    const sx = (x / Math.max(boxSize.width, 1)) * PAD_WIDTH;
    const sy = (y / Math.max(boxSize.height, 1)) * PAD_HEIGHT;
    return `${sx.toFixed(1)},${sy.toFixed(1)}`;
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        if (onDrawingChange) onDrawingChange(true);
        const { locationX, locationY } = evt.nativeEvent;
        const start = `M${scalePoint(locationX, locationY)}`;
        currentPathRef.current = start;
        setActivePath(start);
      },
      onPanResponderMove: (evt) => {
        const { locationX, locationY } = evt.nativeEvent;
        const next = `${currentPathRef.current} L${scalePoint(locationX, locationY)}`;
        currentPathRef.current = next;
        setActivePath(next);
      },
      onPanResponderRelease: () => {
        if (onDrawingChange) onDrawingChange(false);
        if (currentPathRef.current) {
          const updated = [...pathsRef.current, currentPathRef.current];
          pathsRef.current = updated;
          setPaths(updated);
          setActivePath('');
          currentPathRef.current = '';
          onChange(buildSvgMarkup(updated));
        }
      },
      onPanResponderTerminate: () => {
        if (onDrawingChange) onDrawingChange(false);
      },
    })
  ).current;

  const handleClear = () => {
    pathsRef.current = [];
    currentPathRef.current = '';
    setPaths([]);
    setActivePath('');
    onChange('');
  };

  const hasSignature = paths.length > 0 || Boolean(activePath) || Boolean(value);

  return (
    <View style={s.wrap}>
      <View style={s.header}>
        <Text style={s.label}>{label}</Text>
        <TouchableOpacity
          style={s.clearBtn}
          onPress={handleClear}
          activeOpacity={0.75}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        >
          <Eraser size={12} color={C.caramelText} style={{ marginRight: 4 }} />
          <Text style={s.clearText}>Clear</Text>
        </TouchableOpacity>
      </View>

      <View
        style={[s.pad, error && s.padError]}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          if (width > 0 && height > 0) setBoxSize({ width, height });
        }}
        {...panResponder.panHandlers}
      >
        <Svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${PAD_WIDTH} ${PAD_HEIGHT}`}
          style={StyleSheet.absoluteFill}
        >
          {paths.map((d, idx) => (
            <Path
              key={idx}
              d={d}
              fill="none"
              stroke={C.text}
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
          {activePath ? (
            <Path
              d={activePath}
              fill="none"
              stroke={C.text}
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}
        </Svg>

        <View style={s.baseline} pointerEvents="none" />
        {!hasSignature ? (
          <Text style={s.placeholder} pointerEvents="none">
            Draw signature here
          </Text>
        ) : null}
      </View>

      {error ? <Text style={s.errorText}>{error}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { marginBottom: 14 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  label: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 12.5,
    color: C.text,
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.caramelBg,
    borderWidth: 1,
    borderColor: C.caramelBorder,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
  },
  clearText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 11,
    color: C.caramelText,
  },
  pad: {
    height: 112,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderStyle: 'dashed',
    borderColor: C.caramelBorder,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  padError: {
    borderColor: C.coral,
    backgroundColor: '#FFF9F8',
  },
  baseline: {
    position: 'absolute',
    left: 18,
    right: 18,
    bottom: 24,
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  placeholder: {
    fontFamily: 'Outfit-Regular',
    fontSize: 12,
    color: C.textMuted,
  },
  errorText: {
    fontFamily: 'Outfit-Medium',
    fontSize: 11.5,
    color: C.coral,
    marginTop: 4,
  },
});
