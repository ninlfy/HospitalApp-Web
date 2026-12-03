<script setup lang="ts">
import {ref,onMounted,onBeforeUnmount,watch} from 'vue';
import {Chart,registerables} from 'chart.js';
Chart.register(...registerables);const props=defineProps<{items:{label:string,value:number}[]}>();const canvas=ref<HTMLCanvasElement>();let chart:Chart|undefined;
function draw(){if(!canvas.value)return;chart?.destroy();chart=new Chart(canvas.value,{type:'bar',data:{labels:props.items.map(x=>x.label),datasets:[{label:'Количество',data:props.items.map(x=>x.value),backgroundColor:'#315f91',borderRadius:3,maxBarThickness:52}]},options:{responsive:true,maintainAspectRatio:false,animation:false,plugins:{legend:{display:false}},scales:{y:{beginAtZero:true,ticks:{precision:0},grid:{color:'#edf0f4'}},x:{grid:{display:false}}}}});}
onMounted(draw);watch(()=>props.items,draw,{deep:true});onBeforeUnmount(()=>chart?.destroy());
</script><template><div class="chart"><canvas ref="canvas" aria-label="Диаграмма отчёта" role="img"></canvas></div></template>
