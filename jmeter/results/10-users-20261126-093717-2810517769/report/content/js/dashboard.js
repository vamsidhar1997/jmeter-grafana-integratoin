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

    var data = {"OkPercent": 46.666666666666664, "KoPercent": 53.333333333333336};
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
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [0.42083333333333334, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [0.0, 500, 1500, "ReqRes GET Users 2"], "isController": false}, {"data": [1.0, 500, 1500, "JSONPlaceholder GET Posts 3"], "isController": false}, {"data": [0.85, 500, 1500, "JSONPlaceholder GET Posts 2"], "isController": false}, {"data": [0.0, 500, 1500, "ReqRes GET Users 3"], "isController": false}, {"data": [0.2, 500, 1500, "JSONPlaceholder GET Posts 1"], "isController": false}, {"data": [0.0, 500, 1500, "ReqRes GET Users 1"], "isController": false}, {"data": [0.0, 500, 1500, "ReqRes GET Users 6"], "isController": false}, {"data": [0.0, 500, 1500, "ReqRes GET Users 4"], "isController": false}, {"data": [0.0, 500, 1500, "ReqRes GET Users 5"], "isController": false}, {"data": [1.0, 500, 1500, "JSONPlaceholder GET Posts 6"], "isController": false}, {"data": [1.0, 500, 1500, "JSONPlaceholder GET Posts 5"], "isController": false}, {"data": [1.0, 500, 1500, "JSONPlaceholder GET Posts 4"], "isController": false}]}, function(index, item){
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
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 120, 64, 53.333333333333336, 642.883333333333, 169, 10792, 211.0, 654.1, 1517.449999999999, 10732.149999999998, 8.722197993894461, 128.85038761538743, 1.1021996293065854], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["ReqRes GET Users 2", 10, 10, 100.0, 214.6, 207, 221, 214.5, 220.8, 221.0, 221.0, 1.029654036243822, 3.410025129993822, 0.13071779757001648], "isController": false}, {"data": ["JSONPlaceholder GET Posts 3", 10, 0, 0.0, 196.0, 173, 212, 197.0, 211.9, 212.0, 212.0, 1.031778786628147, 28.767282294676022, 0.13904831304168386], "isController": false}, {"data": ["JSONPlaceholder GET Posts 2", 10, 0, 0.0, 341.1, 187, 596, 214.0, 592.6, 596.0, 596.0, 1.0301844030081386, 28.72363371793551, 0.13883344493664365], "isController": false}, {"data": ["ReqRes GET Users 3", 10, 10, 100.0, 208.8, 194, 225, 211.0, 224.1, 225.0, 225.0, 1.0281719103434095, 3.4064218974912603, 0.13052963705531564], "isController": false}, {"data": ["JSONPlaceholder GET Posts 1", 10, 4, 40.0, 4961.8, 857, 10792, 1522.5, 10763.5, 10792.0, 10792.0, 0.9266123054114158, 16.68571771914381, 0.07492529188287621], "isController": false}, {"data": ["ReqRes GET Users 1", 10, 10, 100.0, 557.8, 415, 680, 608.5, 677.5, 680.0, 680.0, 1.0280662074637605, 3.4005498547856483, 0.13051621774442274], "isController": false}, {"data": ["ReqRes GET Users 6", 10, 10, 100.0, 218.79999999999998, 194, 264, 213.5, 262.6, 264.0, 264.0, 1.0210332856851134, 3.376389562487237, 0.1296233663467429], "isController": false}, {"data": ["ReqRes GET Users 4", 10, 10, 100.0, 211.5, 197, 233, 209.0, 231.8, 233.0, 233.0, 1.0281719103434095, 3.4037108973370342, 0.13052963705531564], "isController": false}, {"data": ["ReqRes GET Users 5", 10, 10, 100.0, 214.99999999999997, 198, 247, 212.5, 244.5, 247.0, 247.0, 1.027326895418122, 3.4020170921512225, 0.1304223597698788], "isController": false}, {"data": ["JSONPlaceholder GET Posts 6", 10, 0, 0.0, 199.8, 171, 251, 199.0, 246.3, 251.0, 251.0, 1.0224948875255624, 28.506039110429448, 0.13779716257668712], "isController": false}, {"data": ["JSONPlaceholder GET Posts 5", 10, 0, 0.0, 195.3, 169, 207, 201.0, 207.0, 207.0, 207.0, 1.029654036243822, 28.707639389415156, 0.13876196972817134], "isController": false}, {"data": ["JSONPlaceholder GET Posts 4", 10, 0, 0.0, 194.10000000000002, 169, 207, 197.0, 206.5, 207.0, 207.0, 1.0294420424130122, 28.701527756331068, 0.1387334002470661], "isController": false}]}, function(index, item){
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
    createTable($("#errorsTable"), {"supportsControllersDiscrimination": false, "titles": ["Type of error", "Number of errors", "% in errors", "% in all samples"], "items": [{"data": ["Non HTTP response code: javax.net.ssl.SSLException/Non HTTP response message: Read timed out", 4, 6.25, 3.3333333333333335], "isController": false}, {"data": ["429/Too Many Requests", 60, 93.75, 50.0], "isController": false}]}, function(index, item){
        switch(index){
            case 2:
            case 3:
                item = item.toFixed(2) + '%';
                break;
        }
        return item;
    }, [[1, 1]]);

        // Create top5 errors by sampler
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 120, 64, "429/Too Many Requests", 60, "Non HTTP response code: javax.net.ssl.SSLException/Non HTTP response message: Read timed out", 4, "", "", "", "", "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": ["ReqRes GET Users 2", 10, 10, "429/Too Many Requests", 10, "", "", "", "", "", "", "", ""], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": ["ReqRes GET Users 3", 10, 10, "429/Too Many Requests", 10, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["JSONPlaceholder GET Posts 1", 10, 4, "Non HTTP response code: javax.net.ssl.SSLException/Non HTTP response message: Read timed out", 4, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["ReqRes GET Users 1", 10, 10, "429/Too Many Requests", 10, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["ReqRes GET Users 6", 10, 10, "429/Too Many Requests", 10, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["ReqRes GET Users 4", 10, 10, "429/Too Many Requests", 10, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["ReqRes GET Users 5", 10, 10, "429/Too Many Requests", 10, "", "", "", "", "", "", "", ""], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
