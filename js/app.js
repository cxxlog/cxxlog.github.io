/*!========================================================================
 *  hexo-theme-snippet: app.js v1.0.0
 * ======================================================================== */
(function initApp() {
  var $body = document.body,
    $mnav = document.getElementById("mnav"), //获取导航三角图标
    $mainMenu = document.getElementById("main-menu"), //手机导航
    $process = document.getElementById("process"), //进度条
    $ajaxImgs = document.querySelectorAll(".img-ajax"), //图片懒加载
    $commentsCounter = document.getElementById("comments-count"),
    $gitcomment = document.getElementById("gitcomment"),
    $backToTop = document.getElementById("back-to-top"),
    $toc = document.getElementById("article-toc"),
    $comments = document.getElementById("comments"), //留言板，目录底边与其对齐
    $mainContent = document.querySelector(".main-content"), //无留言板时兜底
    timer = null;
  //目录在文档中的自然位置（悬浮/还原的切换阈值）；悬浮后 offsetTop 会变成视口坐标，不能实时读
  var tocTop = $toc ? $toc.offsetTop : 0;

  //设备判断
  var isPC = true;
  (function (designPercent) {
    function params(u, p) {
      var m = new RegExp("(?:&|/?)" + p + "=([^&$]+)").exec(u);
      return m ? m[1] : "";
    }
    if (
      /iphone|ios|android|ipod/i.test(navigator.userAgent.toLowerCase()) ==
        true &&
      params(location.search, "from") != "mobile"
    ) {
      isPC = false;
    }
  })();

  //文章目录：默认展开两层，子目录可手动展开或收起
  function initToc() {
    if (!$toc) return;

    var $tocList = $toc.querySelector(".toc");
    var defaultExpandedDepth = 2;
    var childListId = 0;
    if (!$tocList) return;

    function getChildList($item) {
      for (
        var $child = $item.firstElementChild;
        $child;
        $child = $child.nextElementSibling
      ) {
        if (
          $child.tagName.toLowerCase() === "ol" &&
          $child.classList.contains("toc-child")
        ) {
          return $child;
        }
      }
      return null;
    }

    function setExpanded($item, $button, $childList, isExpanded) {
      var label = isExpanded ? "收起子目录" : "展开子目录";
      $item.classList.toggle("is-expanded", isExpanded);
      $item.classList.toggle("is-collapsed", !isExpanded);
      $button.setAttribute("aria-expanded", isExpanded ? "true" : "false");
      $button.setAttribute("aria-label", label);
      $button.setAttribute("title", label);
      $childList.hidden = !isExpanded;
    }

    function setupList($list, depth) {
      for (
        var $item = $list.firstElementChild;
        $item;
        $item = $item.nextElementSibling
      ) {
        var $childList = getChildList($item);
        if (!$childList) continue;

        var $button = document.createElement("button");
        $button.setAttribute("type", "button");
        $button.setAttribute("class", "toc-toggle");
        $childList.id =
          $childList.id || "article-toc-children-" + ++childListId;
        $button.setAttribute("aria-controls", $childList.id);
        $item.insertBefore($button, $item.firstChild);
        setExpanded($item, $button, $childList, depth < defaultExpandedDepth);

        (function ($currentItem, $currentButton, $currentChildList) {
          $currentButton.onclick = function () {
            setExpanded(
              $currentItem,
              $currentButton,
              $currentChildList,
              $currentButton.getAttribute("aria-expanded") !== "true"
            );
          };
        })($item, $button, $childList);

        setupList($childList, depth + 1);
      }
    }

    setupList($tocList, 1);
  }
  initToc();

  //手机菜单导航
  $mnav.onclick = function () {
    var navOpen = $mainMenu.getAttribute("class");
    if (navOpen.indexOf("in") != "-1") {
      $mainMenu.setAttribute("class", "collapse navbar-collapse");
    } else {
      $mainMenu.setAttribute("class", "collapse navbar-collapse in");
    }
  };

  //首页文章图片懒加载
  function imgsAjax($targetEles) {
    if (!$targetEles) return;
    var _length = $targetEles.length;
    if (_length > 0) {
      var scrollBottom = getScrollTop() + window.innerHeight;
      for (var i = 0; i < _length; i++) {
        (function (index) {
          var $this = $targetEles[index];
          var $this_offsetZero =
            $this.getBoundingClientRect().top +
            window.pageYOffset -
            document.documentElement.clientTop;
          if (
            scrollBottom >= $this_offsetZero &&
            $this.getAttribute("data-src") &&
            $this.getAttribute("data-src").length > 0
          ) {
            if ($this.nodeName.toLowerCase() === "img") {
              $this.src = $this.getAttribute("data-src");
              $this.style.display = "block";
            } else {
              var imgObj = new Image();
              imgObj.onload = function () {
                $this.innerHTML = "";
              };
              imgObj.src = $this.getAttribute("data-src");
              $this.style.backgroundImage =
                "url(" + $this.getAttribute("data-src") + ")";
            }
            $this.removeAttribute("data-src"); //为了优化，移除
          }
        })(i);
      }
    }
  }

  //获取滚动高度
  function getScrollTop() {
    return $body.scrollTop || document.documentElement.scrollTop;
  }
  //滚动回调
  var scrollCallback = function () {
    if ($process) {
      $process.style.width =
        (getScrollTop() / ($body.scrollHeight - window.innerHeight)) * 100 +
        "%";
    }
    isPC && getScrollTop() >= 300
      ? $backToTop.removeAttribute("class", "hide")
      : $backToTop.setAttribute("class", "hide");
    imgsAjax($ajaxImgs);
  };
  scrollCallback();

  //按当前布局悬浮目录（自然位置必须在设 fixed 之前读取，fixed 后读到的是视口坐标）
  function fixToc() {
    var left = $toc.offsetLeft;
    var width = $toc.offsetWidth;
    $toc.style.position = "fixed";
    $toc.style.top = "5px";
    $toc.style.left = left + "px";
    $toc.style.width = width + "px";
    //目录底边与留言板白框下边缘对齐，避免压到页脚
    var $anchor = $comments || $mainContent;
    if ($anchor) {
      var minBottom = window.innerHeight - $anchor.getBoundingClientRect().bottom;
      $toc.style.bottom = minBottom > 70 ? minBottom + "px" : "";
    }
  }

  //监听滚动事件
  window.addEventListener("scroll", function () {
    if ($toc) {
      if (getScrollTop() <= tocTop) {
        $toc.style = "";
        tocTop = $toc.offsetTop; //还原到文档流后刷新自然位置
      } else {
        fixToc();
      }
    }
    clearTimeout(timer);
    timer = setTimeout(function fn() {
      scrollCallback();
    }, 200);
  });

  //窗口尺寸变化后重新适配目录位置
  window.addEventListener("resize", function () {
    if (!$toc) return;
    var wasFixed = $toc.style.position === "fixed";
    $toc.style = ""; //还原到文档流，读取新布局下的自然位置
    tocTop = $toc.offsetTop;
    if (wasFixed && getScrollTop() > tocTop) {
      fixToc();
    }
  });

  //返回顶部
  $backToTop.onclick = function () {
    cancelAnimationFrame(timer);
    $body.scrollTop = document.documentElement.scrollTop = 0;
  };

  //文章图片灯箱：双击图片放大查看，滚轮缩放、拖拽平移，单击遮罩或按 Esc 关闭
  function initImgLightbox() {
    var $postBody = document.querySelector(".post-body");
    if (!$postBody) return;

    var $overlay = document.createElement("div");
    $overlay.className = "img-lightbox";
    $overlay.setAttribute("aria-hidden", "true");
    $overlay.setAttribute("role", "dialog");
    $overlay.setAttribute("aria-label", "图片放大查看，滚轮缩放、拖拽平移，点击任意处或按 Esc 关闭");
    var $zoomImg = document.createElement("img");
    $zoomImg.alt = "";
    $zoomImg.setAttribute("draggable", "false"); //关闭浏览器原生拖图片的行为
    $overlay.appendChild($zoomImg);
    document.body.appendChild($overlay);

    var scale = 1, tx = 0, ty = 0; //缩放倍数与平移量，1 倍时居中显示
    var baseW = 0, baseH = 0; //图片未缩放时的布局尺寸，用于计算拖拽边界
    var clickTimer = null; //单击延迟关闭的定时器，给双击留出触发时间

    function applyTransform() {
      $zoomImg.style.transform = "translate(" + tx + "px, " + ty + "px) scale(" + scale + ")";
    }
    //限制平移范围：图片超出视口后边缘不许越过视口，未超出时不许移动
    function clampPos() {
      var maxTx = Math.max((baseW * scale - window.innerWidth) / 2, 0);
      var maxTy = Math.max((baseH * scale - window.innerHeight) / 2, 0);
      tx = Math.min(Math.max(tx, -maxTx), maxTx);
      ty = Math.min(Math.max(ty, -maxTy), maxTy);
    }
    function measure() {
      baseW = $zoomImg.offsetWidth;
      baseH = $zoomImg.offsetHeight;
    }
    function setCursor() {
      $overlay.style.cursor = scale > 1 ? "grab" : "";
    }
    //以鼠标位置为中心缩放到 next 倍，滚轮和双击共用；缩放前后鼠标指向的图片位置不动
    function zoomAt(next, clientX, clientY) {
      var rect = $overlay.getBoundingClientRect();
      var px = clientX - rect.left - rect.width / 2;
      var py = clientY - rect.top - rect.height / 2;
      var ratio = next / scale;
      tx = px - (px - tx) * ratio;
      ty = py - (py - ty) * ratio;
      scale = next;
      clampPos();
      applyTransform();
      setCursor();
    }
    function resetZoom() {
      scale = 1;
      tx = 0;
      ty = 0;
      $zoomImg.style.transform = "";
      setCursor();
    }

    function closeLightbox() {
      clearTimeout(clickTimer);
      $overlay.classList.remove("is-open");
      $overlay.setAttribute("aria-hidden", "true");
      resetZoom();
    }
    //单击延迟 250ms 再关闭，避免双击缩放时被单击误关
    $overlay.addEventListener("click", function () {
      if (dragMoved) return; //拖拽结束的那一下不当作点击
      clearTimeout(clickTimer);
      clickTimer = setTimeout(closeLightbox, 250);
    });
    //双击在 1 倍和 2.5 倍之间切换，以鼠标位置为缩放中心
    $overlay.addEventListener("dblclick", function (e) {
      e.preventDefault();
      clearTimeout(clickTimer);
      zoomAt(scale > 1 ? 1 : 2.5, e.clientX, e.clientY);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" || e.key === "Esc") closeLightbox();
    });
    //滚轮缩放：向上滚放大，向下滚缩小，以鼠标位置为缩放中心，并阻止页面跟着滚动
    $overlay.addEventListener(
      "wheel",
      function (e) {
        if (!$overlay.classList.contains("is-open")) return;
        e.preventDefault();
        var next = scale + (e.deltaY < 0 ? 0.2 : -0.2);
        next = Math.min(Math.max(next, 0.5), 5); //限制在 0.5~5 倍之间
        zoomAt(next, e.clientX, e.clientY);
      },
      { passive: false }
    );

    //按住拖拽平移，参考微信文章图片查看器的交互
    var dragging = false, dragMoved = false; //dragMoved 用来区分拖拽和点击
    var startX = 0, startY = 0, startTx = 0, startTy = 0;
    $overlay.addEventListener("mousedown", function (e) {
      if (e.button !== 0) return;
      dragging = true;
      dragMoved = false;
      startX = e.clientX;
      startY = e.clientY;
      startTx = tx;
      startTy = ty;
      $zoomImg.style.transition = "none"; //拖拽要跟手，去掉过渡动画
      e.preventDefault(); //阻止图片原生拖拽和文字选中
    });
    document.addEventListener("mousemove", function (e) {
      if (!dragging) return;
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      //位移超过 3px 才算真的在拖，避免误判点击
      if (!dragMoved && Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
      dragMoved = true;
      $overlay.style.cursor = "grabbing";
      tx = startTx + dx;
      ty = startTy + dy;
      clampPos();
      applyTransform();
    });
    document.addEventListener("mouseup", function () {
      if (!dragging) return;
      dragging = false;
      $zoomImg.style.transition = "";
      setCursor();
    });

    $postBody.addEventListener("dblclick", function (e) {
      var $img = e.target;
      if (!$img || $img.nodeName.toLowerCase() !== "img") return;
      //懒加载占位未显示真实图片时不放大
      if ($img.classList.contains("img-ajax") && !$img.getAttribute("src")) return;
      $zoomImg.src = $img.currentSrc || $img.src;
      $zoomImg.alt = $img.alt || "";
      resetZoom(); //换一张图时还原缩放
      $overlay.classList.add("is-open");
      $overlay.setAttribute("aria-hidden", "false");
      measure();
      //图片可能异步加载，加载完成后按真实尺寸重新校正边界
      $zoomImg.onload = function () {
        measure();
        clampPos();
        applyTransform();
      };
    });
    //窗口尺寸变化时重新校正边界
    window.addEventListener("resize", function () {
      if (!$overlay.classList.contains("is-open")) return;
      measure();
      clampPos();
      applyTransform();
    });
  }
  initImgLightbox();

  //GIF 转换来的演示视频：进入视口才加载并播放，离开视口暂停，避免一次拉全部视频
  var $gifVideos = document.querySelectorAll(".gif-video");
  if ("IntersectionObserver" in window && $gifVideos.length) {
    var videoObserver = new IntersectionObserver(
      function (entries) {
        for (var i = 0; i < entries.length; i++) {
          var v = entries[i].target;
          if (entries[i].isIntersecting) {
            var p = v.play();
            if (p && p.catch) p.catch(function () {});
          } else {
            v.pause();
          }
        }
      },
      { rootMargin: "200px" }
    );
    $gifVideos.forEach(function (v) {
      videoObserver.observe(v);
    });
  }
})();
