// AniMulator ExtendScript host layer (strict ES3 IIFE namespace)
var AniMulator = (function () {
    function ping() {
        return "ok";
    }

    function getRenderStatus() {
        try {
            if (!app || !app.project || !app.project.renderQueue) {
                return "IDLE|";
            }
            var rq = app.project.renderQueue;
            var total = rq.numItems;
            var renderingName = "";
            var lastDoneName = "";
            var lastErrName = "";
            for (var i = 1; i <= total; i++) {
                var item = rq.item(i);
                var st = item.status;
                var name = "";
                try {
                    name = item.comp ? item.comp.name : ("Item " + i);
                } catch (e) {
                    name = "Item " + i;
                }
                if (st === RQItemStatus.RENDERING) {
                    renderingName = name;
                } else if (st === RQItemStatus.DONE) {
                    lastDoneName = name;
                } else if (st === RQItemStatus.ERR_STOPPED) {
                    lastErrName = name;
                }
            }
            if (renderingName !== "") {
                return "RENDERING|" + renderingName;
            }
            if (lastErrName !== "") {
                return "ERROR|" + lastErrName;
            }
            if (lastDoneName !== "") {
                return "DONE|" + lastDoneName;
            }
            return "IDLE|";
        } catch (err) {
            return "IDLE|";
        }
    }

    return {
        ping: ping,
        getRenderStatus: getRenderStatus
    };
})();
