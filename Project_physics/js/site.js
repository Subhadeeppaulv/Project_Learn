/* Project Physics - shared site behaviour
   Handles the little multiple-choice "check yourself" widgets that
   appear in every chapter. Each widget looks like:

   <div class="check" data-answer="2">
     <div class="q">...question...</div>
     <div class="opts">
        <button class="opt">choice A</button>
        <button class="opt">choice B</button>
        ...
     </div>
     <div class="fb"></div>
   </div>

   data-answer is the 1-based index of the correct option.
*/
(function(){
  function initChecks(){
    document.querySelectorAll(".check").forEach(function(box){
      var correctIndex = parseInt(box.getAttribute("data-answer"), 10);
      var opts = box.querySelectorAll(".opt");
      var fb = box.querySelector(".fb");
      opts.forEach(function(btn, i){
        btn.addEventListener("click", function(){
          opts.forEach(function(b){ b.classList.remove("correct","wrong"); b.disabled = true; });
          if(i + 1 === correctIndex){
            btn.classList.add("correct");
            fb.textContent = "Correct - " + (btn.getAttribute("data-explain") || "nice work.");
          } else {
            btn.classList.add("wrong");
            opts[correctIndex-1].classList.add("correct");
            fb.textContent = (btn.getAttribute("data-explain") || "Not quite. The highlighted option is correct.");
          }
        });
      });
    });
  }

  // Small helper other scripts can reuse: clamp a number between bounds.
  window.PLclamp = function(v, lo, hi){ return Math.max(lo, Math.min(hi, v)); };

  // Helper: format numbers nicely for readouts.
  window.PLfmt = function(v, digits){
    digits = digits === undefined ? 2 : digits;
    if(!isFinite(v)) return "-";
    return Number(v.toFixed(digits)).toString();
  };

  // Resize a canvas for crisp rendering on hi-dpi screens while keeping
  // the CSS size controlled by the layout / stylesheet.
  window.PLsetupCanvas = function(canvas, cssHeight){
    var dpr = window.devicePixelRatio || 1;
    function resize(){
      var w = canvas.parentElement.clientWidth;
      var h = cssHeight;
      canvas.style.height = h + "px";
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      var ctx = canvas.getContext("2d");
      ctx.setTransform(dpr,0,0,dpr,0,0);
    }
    window.addEventListener("resize", resize);
    resize();
    return canvas.getContext("2d");
  };

  document.addEventListener("DOMContentLoaded", initChecks);
})();
