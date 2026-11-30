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

    var data = {"OkPercent": 45.833333333333336, "KoPercent": 54.166666666666664};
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
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [0.4166666666666667, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [0.0, 500, 1500, "ReqRes GET Users 2"], "isController": false}, {"data": [0.875, 500, 1500, "JSONPlaceholder GET Posts 3"], "isController": false}, {"data": [0.75, 500, 1500, "JSONPlaceholder GET Posts 2"], "isController": false}, {"data": [0.0, 500, 1500, "ReqRes GET Users 3"], "isController": false}, {"data": [0.375, 500, 1500, "JSONPlaceholder GET Posts 1"], "isController": false}, {"data": [0.0, 500, 1500, "ReqRes GET Users 1"], "isController": false}, {"data": [0.0, 500, 1500, "ReqRes GET Users 6"], "isController": false}, {"data": [0.0, 500, 1500, "ReqRes GET Users 4"], "isController": false}, {"data": [0.0, 500, 1500, "ReqRes GET Users 5"], "isController": false}, {"data": [1.0, 500, 1500, "JSONPlaceholder GET Posts 6"], "isController": false}, {"data": [1.0, 500, 1500, "JSONPlaceholder GET Posts 5"], "isController": false}, {"data": [1.0, 500, 1500, "JSONPlaceholder GET Posts 4"], "isController": false}]}, function(index, item){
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
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 48, 26, 54.166666666666664, 699.3333333333335, 183, 10411, 206.5, 681.5000000000001, 6032.399999999975, 10411.0, 2.073792447939169, 30.204074813142658, 0.25973035297675623], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["ReqRes GET Users 2", 4, 4, 100.0, 225.0, 209, 247, 222.0, 247.0, 247.0, 247.0, 0.20822488287350338, 0.6897449245184799, 0.026434799583550234], "isController": false}, {"data": ["JSONPlaceholder GET Posts 3", 4, 0, 0.0, 284.25, 192, 545, 200.0, 545.0, 545.0, 545.0, 0.20478165156401987, 5.709488429836687, 0.027597527261557363], "isController": false}, {"data": ["JSONPlaceholder GET Posts 2", 4, 1, 25.0, 2660.5, 194, 10032, 208.0, 10032.0, 10032.0, 10032.0, 0.20887728459530025, 4.534003753263708, 0.021112108355091384], "isController": false}, {"data": ["ReqRes GET Users 3", 4, 4, 100.0, 206.0, 192, 212, 210.0, 212.0, 212.0, 212.0, 0.20463498235023278, 0.6771539430603162, 0.025979050493681894], "isController": false}, {"data": ["JSONPlaceholder GET Posts 1", 4, 1, 25.0, 3211.75, 525, 10411, 955.5, 10411.0, 10411.0, 10411.0, 0.37957866767887644, 8.24082338916303, 0.038365617289808314], "isController": false}, {"data": ["ReqRes GET Users 1", 4, 4, 100.0, 600.5, 396, 672, 667.0, 672.0, 672.0, 672.0, 0.4087471898630697, 1.3516798551502147, 0.05189173308808502], "isController": false}, {"data": ["ReqRes GET Users 6", 4, 4, 100.0, 208.25, 194, 234, 202.5, 234.0, 234.0, 234.0, 0.20501255701911744, 0.6774023307365077, 0.026026984777817643], "isController": false}, {"data": ["ReqRes GET Users 4", 4, 4, 100.0, 205.5, 194, 215, 206.5, 215.0, 215.0, 215.0, 0.20476068594829794, 0.6776198969797799, 0.02599500895828001], "isController": false}, {"data": ["ReqRes GET Users 5", 4, 4, 100.0, 203.5, 193, 213, 204.0, 213.0, 213.0, 213.0, 0.20488654407621779, 0.6762856630640782, 0.026010987040926088], "isController": false}, {"data": ["JSONPlaceholder GET Posts 6", 4, 0, 0.0, 193.25, 183, 200, 195.0, 200.0, 200.0, 200.0, 0.20498103925386904, 5.713946557599672, 0.027624397868197193], "isController": false}, {"data": ["JSONPlaceholder GET Posts 5", 4, 0, 0.0, 195.25, 186, 205, 195.0, 205.0, 205.0, 205.0, 0.20483408439164277, 5.710750268844736, 0.027604593404342483], "isController": false}, {"data": ["JSONPlaceholder GET Posts 4", 4, 0, 0.0, 198.25, 190, 203, 200.0, 203.0, 203.0, 203.0, 0.2047921359819783, 5.70958075209912, 0.027598940200696292], "isController": false}]}, function(index, item){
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
    createTable($("#errorsTable"), {"supportsControllersDiscrimination": false, "titles": ["Type of error", "Number of errors", "% in errors", "% in all samples"], "items": [{"data": ["Non HTTP response code: javax.net.ssl.SSLException/Non HTTP response message: Read timed out", 2, 7.6923076923076925, 4.166666666666667], "isController": false}, {"data": ["429/Too Many Requests", 24, 92.3076923076923, 50.0], "isController": false}]}, function(index, item){
        switch(index){
            case 2:
            case 3:
                item = item.toFixed(2) + '%';
                break;
        }
        return item;
    }, [[1, 1]]);

        // Create top5 errors by sampler
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 48, 26, "429/Too Many Requests", 24, "Non HTTP response code: javax.net.ssl.SSLException/Non HTTP response message: Read timed out", 2, "", "", "", "", "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": ["ReqRes GET Users 2", 4, 4, "429/Too Many Requests", 4, "", "", "", "", "", "", "", ""], "isController": false}, {"data": [], "isController": false}, {"data": ["JSONPlaceholder GET Posts 2", 4, 1, "Non HTTP response code: javax.net.ssl.SSLException/Non HTTP response message: Read timed out", 1, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["ReqRes GET Users 3", 4, 4, "429/Too Many Requests", 4, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["JSONPlaceholder GET Posts 1", 4, 1, "Non HTTP response code: javax.net.ssl.SSLException/Non HTTP response message: Read timed out", 1, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["ReqRes GET Users 1", 4, 4, "429/Too Many Requests", 4, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["ReqRes GET Users 6", 4, 4, "429/Too Many Requests", 4, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["ReqRes GET Users 4", 4, 4, "429/Too Many Requests", 4, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["ReqRes GET Users 5", 4, 4, "429/Too Many Requests", 4, "", "", "", "", "", "", "", ""], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
