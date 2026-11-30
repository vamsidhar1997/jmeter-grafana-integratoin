/*
   Licensed to the Apache Software Foundation (ASF) under one or more
   contributor license agreements.  See the NOTICE file distributed with
   this work for additional information regarding copyright ownership.
   The ASF licenses this file to You under the Apache License, Version 2.0
   (the "License"); you may not use this file except in compliance with
   the License.  You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.
*/
var showControllersOnly = false;
var seriesFilter = "";
var filtersOnlySampleSeries = true;

/*
 * Add header in statistics table to group metrics by category
 * format
 *
 */
function summaryTableHeader(header) {
    var newRow = header.insertRow(-1);
    newRow.className = "tablesorter-no-sort";
    var cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Requests";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 3;
    cell.innerHTML = "Executions";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 7;
    cell.innerHTML = "Response Times (ms)";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Throughput";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 2;
    cell.innerHTML = "Network (KB/sec)";
    newRow.appendChild(cell);
}

/*
 * Populates the table identified by id parameter with the specified data and
 * format
 *
 */
function createTable(table, info, formatter, defaultSorts, seriesIndex, headerCreator) {
    var tableRef = table[0];

    // Create header and populate it with data.titles array
    var header = tableRef.createTHead();

    // Call callback is available
    if(headerCreator) {
        headerCreator(header);
    }

    var newRow = header.insertRow(-1);
    for (var index = 0; index < info.titles.length; index++) {
        var cell = document.createElement('th');
        cell.innerHTML = info.titles[index];
        newRow.appendChild(cell);
    }

    var tBody;

    // Create overall body if defined
    if(info.overall){
        tBody = document.createElement('tbody');
        tBody.className = "tablesorter-no-sort";
        tableRef.appendChild(tBody);
        var newRow = tBody.insertRow(-1);
        var data = info.overall.data;
        for(var index=0;index < data.length; index++){
            var cell = newRow.insertCell(-1);
            cell.innerHTML = formatter ? formatter(index, data[index]): data[index];
        }
    }

    // Create regular body
    tBody = document.createElement('tbody');
    tableRef.appendChild(tBody);

    var regexp;
    if(seriesFilter) {
        regexp = new RegExp(seriesFilter, 'i');
    }
    // Populate body with data.items array
    for(var index=0; index < info.items.length; index++){
        var item = info.items[index];
        if((!regexp || filtersOnlySampleSeries && !info.supportsControllersDiscrimination || regexp.test(item.data[seriesIndex]))
                &&
                (!showControllersOnly || !info.supportsControllersDiscrimination || item.isController)){
            if(item.data.length > 0) {
                var newRow = tBody.insertRow(-1);
                for(var col=0; col < item.data.length; col++){
                    var cell = newRow.insertCell(-1);
                    cell.innerHTML = formatter ? formatter(col, item.data[col]) : item.data[col];
                }
            }
        }
    }

    // Add support of columns sort
    table.tablesorter({sortList : defaultSorts});
}

$(document).ready(function() {

    // Customize table sorter default options
    $.extend( $.tablesorter.defaults, {
        theme: 'blue',
        cssInfoBlock: "tablesorter-no-sort",
        widthFixed: true,
        widgets: ['zebra']
    });

    var data = {"OkPercent": 100.0, "KoPercent": 0.0};
    var dataset = [
        {
            "label" : "FAIL",
            "data" : data.KoPercent,
            "color" : "#FF6347"
        },
        {
            "label" : "PASS",
            "data" : data.OkPercent,
            "color" : "#9ACD32"
        }];
    $.plot($("#flot-requests-summary"), dataset, {
        series : {
            pie : {
                show : true,
                radius : 1,
                label : {
                    show : true,
                    radius : 3 / 4,
                    formatter : function(label, series) {
                        return '<div style="font-size:8pt;text-align:center;padding:2px;color:white;">'
                            + label
                            + '<br/>'
                            + Math.round10(series.percent, -2)
                            + '%</div>';
                    },
                    background : {
                        opacity : 0.5,
                        color : '#000'
                    }
                }
            }
        },
        legend : {
            show : true
        }
    });

    // Creates APDEX table
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [0.9128787878787878, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [1.0, 500, 1500, "jsonplace3"], "isController": false}, {"data": [1.0, 500, 1500, "reqres10-0"], "isController": false}, {"data": [1.0, 500, 1500, "reqres10-1"], "isController": false}, {"data": [1.0, 500, 1500, "jsonplace5"], "isController": false}, {"data": [1.0, 500, 1500, "reqres12-0"], "isController": false}, {"data": [1.0, 500, 1500, "reqres12-1"], "isController": false}, {"data": [1.0, 500, 1500, "reqres8-0"], "isController": false}, {"data": [0.7272727272727273, 500, 1500, "reqres10"], "isController": false}, {"data": [1.0, 500, 1500, "reqres6-1"], "isController": false}, {"data": [0.45454545454545453, 500, 1500, "jsonplace1"], "isController": false}, {"data": [0.7727272727272727, 500, 1500, "reqres12"], "isController": false}, {"data": [1.0, 500, 1500, "reqres8-1"], "isController": false}, {"data": [1.0, 500, 1500, "reqres4-0"], "isController": false}, {"data": [1.0, 500, 1500, "reqres2-1"], "isController": false}, {"data": [1.0, 500, 1500, "reqres6-0"], "isController": false}, {"data": [1.0, 500, 1500, "reqres4-1"], "isController": false}, {"data": [1.0, 500, 1500, "jsonplace7"], "isController": false}, {"data": [1.0, 500, 1500, "reqres2-0"], "isController": false}, {"data": [1.0, 500, 1500, "jsonplace9"], "isController": false}, {"data": [1.0, 500, 1500, "jsonplace11"], "isController": false}, {"data": [0.7272727272727273, 500, 1500, "reqres6"], "isController": false}, {"data": [0.7727272727272727, 500, 1500, "reqres8"], "isController": false}, {"data": [0.8181818181818182, 500, 1500, "reqres2"], "isController": false}, {"data": [0.6363636363636364, 500, 1500, "reqres4"], "isController": false}]}, function(index, item){
        switch(index){
            case 0:
                item = item.toFixed(3);
                break;
            case 1:
            case 2:
                item = formatDuration(item);
                break;
        }
        return item;
    }, [[0, 0]], 3);

    // Create statistics table
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 264, 0, 0.0, 367.91287878787875, 162, 2212, 315.5, 547.0, 632.5, 1328.1500000000015, 11.205432937181664, 941.6622453310697, 2.098282974320883], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["jsonplace3", 11, 0, 0.0, 297.3636363636364, 201, 388, 312.0, 387.8, 388.0, 388.0, 0.6510416666666666, 69.49025934392755, 0.0782012939453125], "isController": false}, {"data": ["reqres10-0", 11, 0, 0.0, 198.72727272727272, 162, 249, 202.0, 241.60000000000002, 249.0, 249.0, 0.6635299794908915, 0.9333835693388829, 0.09978868832187236], "isController": false}, {"data": ["reqres10-1", 11, 0, 0.0, 295.1818181818182, 205, 343, 314.0, 341.4, 343.0, 343.0, 0.6591167835100965, 74.67622292378213, 0.1081363472946252], "isController": false}, {"data": ["jsonplace5", 11, 0, 0.0, 300.09090909090907, 202, 370, 326.0, 368.4, 370.0, 370.0, 0.6552689581223566, 69.941118871746, 0.07870906430571276], "isController": false}, {"data": ["reqres12-0", 11, 0, 0.0, 196.63636363636365, 162, 265, 186.0, 260.20000000000005, 265.0, 265.0, 0.662052362323202, 0.9311286864279267, 0.0995664685525128], "isController": false}, {"data": ["reqres12-1", 11, 0, 0.0, 290.90909090909093, 202, 382, 301.0, 372.00000000000006, 382.0, 382.0, 0.6620922113879861, 75.01315485057782, 0.10862450343084146], "isController": false}, {"data": ["reqres8-0", 11, 0, 0.0, 200.00000000000003, 163, 242, 198.0, 239.0, 242.0, 242.0, 0.6632499246306903, 0.9329307356044618, 0.09974657069641242], "isController": false}, {"data": ["reqres10", 11, 0, 0.0, 494.3636363636364, 367, 546, 519.0, 544.0, 546.0, 546.0, 0.6508105549639096, 74.65063999452727, 0.20464941279138563], "isController": false}, {"data": ["reqres6-1", 11, 0, 0.0, 298.27272727272725, 224, 344, 321.0, 343.6, 344.0, 344.0, 0.6571479777764502, 74.45310399740127, 0.10781334010394886], "isController": false}, {"data": ["jsonplace1", 11, 0, 0.0, 1274.6363636363637, 970, 2212, 1215.0, 2044.2000000000007, 2212.0, 2212.0, 0.5759463846274674, 61.474964739646055, 0.06918105987224461], "isController": false}, {"data": ["reqres12", 11, 0, 0.0, 487.8181818181818, 365, 583, 492.0, 577.0, 583.0, 583.0, 0.6516587677725119, 74.74758636329977, 0.20491613595971564], "isController": false}, {"data": ["reqres8-1", 11, 0, 0.0, 301.1818181818182, 201, 381, 336.0, 375.6, 381.0, 381.0, 0.6602244763219495, 74.80172164786026, 0.10831807814656982], "isController": false}, {"data": ["reqres4-0", 11, 0, 0.0, 203.36363636363635, 173, 249, 201.0, 246.60000000000002, 249.0, 249.0, 0.6578947368421052, 0.9253981010765551, 0.09894120065789475], "isController": false}, {"data": ["reqres2-1", 11, 0, 0.0, 315.7272727272727, 218, 474, 268.0, 465.40000000000003, 474.0, 474.0, 0.6433877288413172, 72.89410468576358, 0.10555579926302859], "isController": false}, {"data": ["reqres6-0", 11, 0, 0.0, 199.18181818181816, 165, 213, 206.0, 212.4, 213.0, 213.0, 0.6596306068601583, 0.9278983456764213, 0.0992022592348285], "isController": false}, {"data": ["reqres4-1", 11, 0, 0.0, 326.09090909090907, 219, 393, 328.0, 392.2, 393.0, 393.0, 0.6517746044913195, 73.84454666483973, 0.10693177104935712], "isController": false}, {"data": ["jsonplace7", 11, 0, 0.0, 301.54545454545456, 194, 443, 303.0, 423.20000000000005, 443.0, 443.0, 0.6576980568011958, 70.20062593423019, 0.07900084080717489], "isController": false}, {"data": ["reqres2-0", 11, 0, 0.0, 200.72727272727275, 163, 244, 199.0, 240.4, 244.0, 244.0, 0.6440658118156801, 0.9060606226945371, 0.0968614599800925], "isController": false}, {"data": ["jsonplace9", 11, 0, 0.0, 306.5454545454545, 196, 382, 321.0, 377.8, 382.0, 382.0, 0.6592747977225053, 70.36874672235541, 0.07919023449205874], "isController": false}, {"data": ["jsonplace11", 11, 0, 0.0, 295.3636363636364, 203, 386, 281.0, 380.8, 386.0, 386.0, 0.6584066558927396, 70.27625957682409, 0.07908595573711617], "isController": false}, {"data": ["reqres6", 11, 0, 0.0, 497.72727272727275, 390, 552, 527.0, 551.2, 552.0, 552.0, 0.6490824334690505, 74.45235974656282, 0.20410599958694756], "isController": false}, {"data": ["reqres8", 11, 0, 0.0, 501.6363636363637, 369, 592, 499.0, 591.0, 592.0, 592.0, 0.6519677572309152, 74.78331796022997, 0.2050132986605026], "isController": false}, {"data": ["reqres2", 11, 0, 0.0, 516.909090909091, 382, 720, 476.0, 703.8000000000001, 720.0, 720.0, 0.6342616617655538, 72.7524140683561, 0.19944556160987142], "isController": false}, {"data": ["reqres4", 11, 0, 0.0, 529.9090909090909, 392, 606, 540.0, 603.8, 606.0, 606.0, 0.6435006435006435, 73.81227742555868, 0.20235078828828829], "isController": false}]}, function(index, item){
        switch(index){
            // Errors pct
            case 3:
                item = item.toFixed(2) + '%';
                break;
            // Mean
            case 4:
            // Mean
            case 7:
            // Median
            case 8:
            // Percentile 1
            case 9:
            // Percentile 2
            case 10:
            // Percentile 3
            case 11:
            // Throughput
            case 12:
            // Kbytes/s
            case 13:
            // Sent Kbytes/s
                item = item.toFixed(2);
                break;
        }
        return item;
    }, [[0, 0]], 0, summaryTableHeader);

    // Create error table
    createTable($("#errorsTable"), {"supportsControllersDiscrimination": false, "titles": ["Type of error", "Number of errors", "% in errors", "% in all samples"], "items": []}, function(index, item){
        switch(index){
            case 2:
            case 3:
                item = item.toFixed(2) + '%';
                break;
        }
        return item;
    }, [[1, 1]]);

        // Create top5 errors by sampler
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 264, 0, "", "", "", "", "", "", "", "", "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
