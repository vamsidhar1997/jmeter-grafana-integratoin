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

    var data = {"OkPercent": 36.111111111111114, "KoPercent": 63.888888888888886};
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
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [0.3333333333333333, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [0.0, 500, 1500, "ReqRes GET Users 2"], "isController": false}, {"data": [0.6666666666666666, 500, 1500, "JSONPlaceholder GET Posts 3"], "isController": false}, {"data": [0.5, 500, 1500, "JSONPlaceholder GET Posts 2"], "isController": false}, {"data": [0.0, 500, 1500, "ReqRes GET Users 3"], "isController": false}, {"data": [0.16666666666666666, 500, 1500, "JSONPlaceholder GET Posts 1"], "isController": false}, {"data": [0.0, 500, 1500, "ReqRes GET Users 1"], "isController": false}, {"data": [0.0, 500, 1500, "ReqRes GET Users 6"], "isController": false}, {"data": [0.0, 500, 1500, "ReqRes GET Users 4"], "isController": false}, {"data": [0.0, 500, 1500, "ReqRes GET Users 5"], "isController": false}, {"data": [1.0, 500, 1500, "JSONPlaceholder GET Posts 6"], "isController": false}, {"data": [1.0, 500, 1500, "JSONPlaceholder GET Posts 5"], "isController": false}, {"data": [0.6666666666666666, 500, 1500, "JSONPlaceholder GET Posts 4"], "isController": false}]}, function(index, item){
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
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 36, 23, 63.888888888888886, 1642.3055555555557, 183, 10546, 208.0, 10034.1, 10347.949999999999, 10546.0, 0.8421446617385608, 10.245796404217742, 0.09443972525030411], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["ReqRes GET Users 2", 3, 3, 100.0, 210.0, 204, 216, 210.0, 216.0, 216.0, 216.0, 0.15701873756934995, 0.5188467464409086, 0.019934019417983877], "isController": false}, {"data": ["JSONPlaceholder GET Posts 3", 3, 1, 33.333333333333336, 3467.3333333333335, 188, 10026, 188.0, 10026.0, 10026.0, 10026.0, 0.10375237765865468, 2.039382673352931, 0.009321502680269756], "isController": false}, {"data": ["JSONPlaceholder GET Posts 2", 3, 1, 33.333333333333336, 3579.6666666666665, 202, 10029, 508.0, 10029.0, 10029.0, 10029.0, 0.15705983979896343, 3.086696213549029, 0.014110844981938118], "isController": false}, {"data": ["ReqRes GET Users 3", 3, 3, 100.0, 210.0, 202, 222, 206.0, 222.0, 222.0, 222.0, 0.10362694300518135, 0.3423871977547496, 0.013155764248704663], "isController": false}, {"data": ["JSONPlaceholder GET Posts 1", 3, 2, 66.66666666666667, 7152.666666666667, 599, 10546, 10313.0, 10546.0, 10546.0, 10546.0, 0.2844680447563057, 3.2509178539256594, 0.01277883794803717], "isController": false}, {"data": ["ReqRes GET Users 1", 3, 3, 100.0, 498.0, 343, 651, 500.0, 651.0, 651.0, 651.0, 0.3035822707953856, 1.0037386472879983, 0.03854071797207043], "isController": false}, {"data": ["ReqRes GET Users 6", 3, 3, 100.0, 200.33333333333334, 191, 209, 201.0, 209.0, 209.0, 209.0, 0.07675775253300583, 0.2540101927898884, 0.009744636552041755], "isController": false}, {"data": ["ReqRes GET Users 4", 3, 3, 100.0, 211.0, 202, 224, 207.0, 224.0, 224.0, 224.0, 0.07726383022561038, 0.25565977677191715, 0.009808884696610693], "isController": false}, {"data": ["ReqRes GET Users 5", 3, 3, 100.0, 208.0, 205, 214, 205.0, 214.0, 214.0, 214.0, 0.0766342248448157, 0.2535265713209186, 0.009728954326001992], "isController": false}, {"data": ["JSONPlaceholder GET Posts 6", 3, 0, 0.0, 202.33333333333334, 183, 238, 186.0, 238.0, 238.0, 238.0, 0.07666555927525492, 2.1375765457693388, 0.010331882011704275], "isController": false}, {"data": ["JSONPlaceholder GET Posts 5", 3, 0, 0.0, 292.0, 188, 496, 192.0, 496.0, 496.0, 496.0, 0.07668515630991027, 2.138023096610516, 0.010334523018327752], "isController": false}, {"data": ["JSONPlaceholder GET Posts 4", 3, 1, 33.333333333333336, 3476.3333333333335, 190, 10046, 193.0, 10046.0, 10046.0, 10046.0, 0.07732955277741978, 1.5199083322593117, 0.0069475770073463075], "isController": false}]}, function(index, item){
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
    createTable($("#errorsTable"), {"supportsControllersDiscrimination": false, "titles": ["Type of error", "Number of errors", "% in errors", "% in all samples"], "items": [{"data": ["Non HTTP response code: javax.net.ssl.SSLException/Non HTTP response message: Read timed out", 5, 21.73913043478261, 13.88888888888889], "isController": false}, {"data": ["429/Too Many Requests", 18, 78.26086956521739, 50.0], "isController": false}]}, function(index, item){
        switch(index){
            case 2:
            case 3:
                item = item.toFixed(2) + '%';
                break;
        }
        return item;
    }, [[1, 1]]);

        // Create top5 errors by sampler
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 36, 23, "429/Too Many Requests", 18, "Non HTTP response code: javax.net.ssl.SSLException/Non HTTP response message: Read timed out", 5, "", "", "", "", "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": ["ReqRes GET Users 2", 3, 3, "429/Too Many Requests", 3, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["JSONPlaceholder GET Posts 3", 3, 1, "Non HTTP response code: javax.net.ssl.SSLException/Non HTTP response message: Read timed out", 1, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["JSONPlaceholder GET Posts 2", 3, 1, "Non HTTP response code: javax.net.ssl.SSLException/Non HTTP response message: Read timed out", 1, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["ReqRes GET Users 3", 3, 3, "429/Too Many Requests", 3, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["JSONPlaceholder GET Posts 1", 3, 2, "Non HTTP response code: javax.net.ssl.SSLException/Non HTTP response message: Read timed out", 2, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["ReqRes GET Users 1", 3, 3, "429/Too Many Requests", 3, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["ReqRes GET Users 6", 3, 3, "429/Too Many Requests", 3, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["ReqRes GET Users 4", 3, 3, "429/Too Many Requests", 3, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["ReqRes GET Users 5", 3, 3, "429/Too Many Requests", 3, "", "", "", "", "", "", "", ""], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": ["JSONPlaceholder GET Posts 4", 3, 1, "Non HTTP response code: javax.net.ssl.SSLException/Non HTTP response message: Read timed out", 1, "", "", "", "", "", "", "", ""], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
