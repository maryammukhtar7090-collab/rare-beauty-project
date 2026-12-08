const prev = document.querySelector(".prev");
const next = document.querySelector(".next");
const mainProduct = document.querySelector(".main-product");
const product = document.querySelector(".product");

const move = 300; 
let currentSlide= 0;

next.addEventListener("click", () => {
     
    currentSlide++;

    mainProduct.style.transform =
    `translateX(-${currentSlide * move}px)`;
 
});

prev.addEventListener("click", () => {

    if(currentSlide > 0){

        currentSlide--;

        mainProduct.style.transform =
        `translateX(-${currentSlide * move}px)`;

    }

});
//////////////
const playBtn = document.querySelector(".play-photo");
const animation = document.querySelector(".animation");
const text = document.querySelector(".beauty-container-text");
const imgs = document.querySelector(".beauty-container-imgs");

playBtn.addEventListener("click",()=>{

    animation.style.animation="slider 40s linear forwards";

});

animation.addEventListener("animationend",()=>{

    animation.style.animation="none";

    text.style.order = "1";      // text left
    imgs.style.order = "2";      // images right

});


let playing = false;

playBtn.addEventListener("click", () => {

    if (playing) {
        animation.style.animationPlayState = "paused";
        playBtn.textContent = "Play photo animation";
    } else {
        animation.style.animationPlayState = "running";
        playBtn.textContent = "Pause photo animation";
    }

    playing = !playing;

});

///////////////////////
const shadeTrack = document.querySelector(".shade-track");
const colorPrev = document.querySelector(".color-prev");
const colorNext = document.querySelector(".color-next");

let shadePosition = 0;

colorNext.addEventListener("click", () => {

    shadePosition -= 83;

    const maxMove =
        shadeTrack.parentElement.clientWidth - shadeTrack.scrollWidth;

    if (shadePosition < maxMove) {
        shadePosition = maxMove;
    }

    shadeTrack.style.transform =
        `translateX(${shadePosition}px)`;
});


colorPrev.addEventListener("click", () => {

    shadePosition += 83;

    if (shadePosition > 0) {
        shadePosition = 0;
    }

    shadeTrack.style.transform =
        `translateX(${shadePosition}px)`;
});
//////////////////////

const products = document.querySelectorAll(".product");
products.forEach(product => {
    const shades = product.querySelectorAll(".move-color");
    const images = product.querySelectorAll(".image");
    shades.forEach((shade, index) => {
        shade.addEventListener("click", () => {
            images.forEach(image => {
                image.style.display = "none";
            });


            images[index].style.display = "block";

        });

    });

});
////////////////////////// hover page /////////////////////////////////
// const shopLink = document.getElementById('shop-link')
// const menu = document.querySelector('.all-product')
// let timer;

//   function openMenu() {
//     clearTimeout(timer);
//     menu.classList.add('show');
//   }

//   function closeMenu() {
//     timer = setTimeout(() => menu.classList.remove('show'), 200);
//   }

//   shopLink.addEventListener('mouseenter', openMenu);
//   shopLink.addEventListener('mouseleave', closeMenu);
//   menu.addEventListener('mouseenter', openMenu);
//   menu.addEventListener('mouseleave', closeMenu);