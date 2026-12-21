import { BarChart, ChordChart, HeatmapChart } from 'echarts/charts';
import {
    CalendarComponent,
    DataZoomComponent,
    GridComponent,
    MarkAreaComponent,
    MarkPointComponent,
    TooltipComponent,
    VisualMapComponent,
} from 'echarts/components';
import * as echarts from 'echarts/core';
import { SVGRenderer } from 'echarts/renderers';

echarts.use([
    BarChart,
    ChordChart,
    HeatmapChart,
    CalendarComponent,
    DataZoomComponent,
    GridComponent,
    MarkAreaComponent,
    MarkPointComponent,
    TooltipComponent,
    VisualMapComponent,
    SVGRenderer,
]);

export { echarts };
export type { EChartsCoreOption, EChartsType } from 'echarts/core';
