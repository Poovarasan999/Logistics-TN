import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Rect, G, Text as SvgText, Path, Circle } from 'react-native-svg';
import { useAppStore } from '../../store/appStore';
import { themeColors } from '../../theme/colors';

interface ChartDataItem {
  label: string;
  value: number;
}

interface CustomChartProps {
  type: 'bar' | 'line' | 'donut';
  data: ChartDataItem[];
  height?: number;
  color?: string;
  title?: string;
}

export default function CustomChart({ type, data, height = 180, color, title }: CustomChartProps) {
  const isDark = useAppStore((state) => state.theme === 'dark');
  const colors = isDark ? themeColors.dark : themeColors.light;
  const screenWidth = Dimensions.get('window').width - 64; // Card padding offsets

  const activeColor = color || colors.primary;

  if (!data || data.length === 0) {
    return (
      <View style={[styles.emptyChart, { height, backgroundColor: colors.surfaceVariant }]}>
        <Text style={{ color: colors.textSecondary }}>No data available</Text>
      </View>
    );
  }

  const values = data.map((d) => d.value);
  const maxValue = Math.max(...values, 1);

  // ------------------------------------------------------------------
  // Type 1: Bar Chart
  // ------------------------------------------------------------------
  if (type === 'bar') {
    const paddingX = 16;
    const chartWidth = screenWidth - paddingX * 2;
    const barWidth = Math.floor(chartWidth / (data.length * 1.5));
    const gap = Math.floor(barWidth / 2);

    return (
      <View style={[styles.chartContainer, { backgroundColor: colors.surface }]}>
        {title && <Text style={[styles.chartTitle, { color: colors.textPrimary }]}>{title}</Text>}
        <View style={styles.chartWrapper}>
          <Svg width={screenWidth} height={height}>
            <G>
              {data.map((item, index) => {
                const barHeight = (item.value / maxValue) * (height - 40);
                const x = index * (barWidth + gap) + gap + paddingX;
                const y = height - barHeight - 20;

                return (
                  <G key={index}>
                    {/* Bar Rect */}
                    <Rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={barHeight}
                      fill={activeColor}
                      rx={6}
                    />
                    {/* Value Label */}
                    <SvgText
                      x={x + barWidth / 2}
                      y={y - 5}
                      fill={colors.textPrimary}
                      fontSize="9"
                      fontWeight="bold"
                      textAnchor="middle"
                    >
                      {item.value}
                    </SvgText>
                    {/* Label Axis */}
                    <SvgText
                      x={x + barWidth / 2}
                      y={height - 5}
                      fill={colors.textSecondary}
                      fontSize="9"
                      textAnchor="middle"
                    >
                      {item.label}
                    </SvgText>
                  </G>
                );
              })}
            </G>
          </Svg>
        </View>
      </View>
    );
  }

  // ------------------------------------------------------------------
  // Type 2: Line Area Chart
  // ------------------------------------------------------------------
  if (type === 'line') {
    const paddingX = 20;
    const chartWidth = screenWidth - paddingX * 2;
    const stepX = chartWidth / (data.length - 1 || 1);
    const chartHeight = height - 40;

    let pathD = '';
    let areaD = '';

    const points = data.map((item, index) => {
      const x = index * stepX + paddingX;
      const y = chartHeight - (item.value / maxValue) * chartHeight + 20;
      return { x, y };
    });

    points.forEach((p, i) => {
      if (i === 0) {
        pathD += `M ${p.x} ${p.y}`;
        areaD += `M ${p.x} ${chartHeight + 20} L ${p.x} ${p.y}`;
      } else {
        pathD += ` L ${p.x} ${p.y}`;
        areaD += ` L ${p.x} ${p.y}`;
      }

      if (i === points.length - 1) {
        areaD += ` L ${p.x} ${chartHeight + 20} Z`;
      }
    });

    return (
      <View style={[styles.chartContainer, { backgroundColor: colors.surface }]}>
        {title && <Text style={[styles.chartTitle, { color: colors.textPrimary }]}>{title}</Text>}
        <View style={styles.chartWrapper}>
          <Svg width={screenWidth} height={height}>
            <G>
              {/* Fill Area */}
              {areaD && <Path d={areaD} fill={`${activeColor}20`} />}

              {/* Stroke Path */}
              {pathD && <Path d={pathD} fill="none" stroke={activeColor} strokeWidth="3" />}

              {/* Data Points (Circles) & Labels */}
              {points.map((p, i) => (
                <G key={i}>
                  <Circle cx={p.x} cy={p.y} r="4" fill={colors.background} stroke={activeColor} strokeWidth="2" />
                  {/* Axis Text */}
                  <SvgText
                    x={p.x}
                    y={height - 5}
                    fill={colors.textSecondary}
                    fontSize="9"
                    textAnchor="middle"
                  >
                    {data[i].label}
                  </SvgText>
                  {/* Hover Values */}
                  <SvgText
                    x={p.x}
                    y={p.y - 8}
                    fill={colors.textPrimary}
                    fontSize="9"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    {data[i].value}
                  </SvgText>
                </G>
              ))}
            </G>
          </Svg>
        </View>
      </View>
    );
  }

  // ------------------------------------------------------------------
  // Type 3: Donut/Pie Chart
  // ------------------------------------------------------------------
  const totalValue = values.reduce((sum, v) => sum + v, 0);
  const size = height - 20;
  const radius = (size - 40) / 2;
  const cx = screenWidth / 2;
  const cy = height / 2;

  let currentAngle = 0;
  const palette = [colors.primary, colors.secondary, colors.success, colors.warning, colors.error];

  return (
    <View style={[styles.chartContainer, { backgroundColor: colors.surface }]}>
      {title && <Text style={[styles.chartTitle, { color: colors.textPrimary }]}>{title}</Text>}
      <View style={styles.donutWrapper}>
        <Svg width={screenWidth} height={height}>
          <G>
            {data.map((item, index) => {
              const sliceAngle = (item.value / totalValue) * 360;
              const percentage = Math.round((item.value / totalValue) * 100);
              
              // Draw donut slice
              const x1 = cx + radius * Math.cos((currentAngle - 90) * (Math.PI / 180));
              const y1 = cy + radius * Math.sin((currentAngle - 90) * (Math.PI / 180));
              
              currentAngle += sliceAngle;
              
              const x2 = cx + radius * Math.cos((currentAngle - 90) * (Math.PI / 180));
              const y2 = cy + radius * Math.sin((currentAngle - 90) * (Math.PI / 180));
              
              const largeArcFlag = sliceAngle > 180 ? 1 : 0;
              
              const pathData = `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2} Z`;
              const sliceColor = palette[index % palette.length];

              return (
                <G key={index}>
                  <Path d={pathData} fill={sliceColor} />
                </G>
              );
            })}
            {/* Center Hole for Donut Look */}
            <Circle cx={cx} cy={cy} r={radius * 0.55} fill={colors.surface} />
          </G>
        </Svg>

        {/* Legend */}
        <View style={styles.legendContainer}>
          {data.map((item, index) => (
            <View key={index} style={styles.legendItem}>
              <View style={[styles.legendIndicator, { backgroundColor: palette[index % palette.length] }]} />
              <Text style={[styles.legendText, { color: colors.textSecondary }]}>
                {item.label}: {item.value} ({Math.round((item.value / totalValue) * 100)}%)
              </Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chartContainer: {
    padding: 16,
    borderRadius: 16,
    marginVertical: 10,
  },
  chartTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  chartWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutWrapper: {
    flexDirection: 'column',
    alignItems: 'center',
  },
  emptyChart: {
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 8,
    marginVertical: 4,
  },
  legendIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 6,
  },
  legendText: {
    fontSize: 10,
    fontWeight: '500',
  },
});
