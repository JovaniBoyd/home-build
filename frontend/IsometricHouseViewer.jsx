import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';

/**
 * Isometric House Viewer Component
 * Displays a 3D house using SVG components based on configuration
 * 
 * Props:
 * - config: House configuration object from backend
 * - style: Architectural style (modern, craftsman, etc.)
 * - onLoad: Callback when house is loaded
 * - onError: Callback when loading fails
 */
const IsometricHouseViewer = ({ 
  config = null, 
  style = 'modern',
  onLoad = () => {},
  onError = () => {}
}) => {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const houseGroupRef = useRef(null);
  const animationFrameRef = useRef(null);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  
  // Rotation state
  const rotationStateRef = useRef({
    velocity: 0,
    current: 0,
    previousMouse: { x: 0, y: 0 }
  });

  // Default configuration if none provided
  const defaultConfig = {
    style: 'modern',
    squareFootage: 2400,
    stories: 2,
    bedrooms: 3,
    bathrooms: 2,
    wallHeight: 10,
    storyHeight: 10,
    wallLength: 40,
    wallDepth: 30,
    roofPitch: 4,
    components: {
      wallPath: `./public/assets/components/${style}/walls/wall-white.svg`,
      windowPath: `./public/assets/components/${style}/windows/window-large.svg`,
      doorPath: `./public/assets/components/${style}/doors/door-front.svg`,
      roofPath: `./public/assets/components/${style}/roofs/roof-flat.svg`
    }
  };

  const houseConfig = config || defaultConfig;

  // SVG Component Loader Class
  class SVGComponentLoader {
    constructor() {
      this.loader = new SVGLoader();
      this.cache = new Map();
    }

    async loadSVG(path) {
      if (this.cache.has(path)) {
        return this.cache.get(path).clone();
      }

      return new Promise((resolve, reject) => {
        this.loader.load(
          path,
          (data) => {
            const paths = data.paths;
            const group = new THREE.Group();

            paths.forEach((path) => {
              const shapes = SVGLoader.createShapes(path);

              shapes.forEach((shape) => {
                const geometry = new THREE.ExtrudeGeometry(shape, {
                  depth: 0.2,
                  bevelEnabled: false
                });

                const material = new THREE.MeshStandardMaterial({
                  color: path.color || 0xffffff,
                  side: THREE.DoubleSide,
                  roughness: 0.7,
                  metalness: 0.1
                });

                const mesh = new THREE.Mesh(geometry, material);
                mesh.castShadow = true;
                group.add(mesh);
              });
            });

            // Center the group
            const box = new THREE.Box3().setFromObject(group);
            const center = box.getCenter(new THREE.Vector3());
            group.position.sub(center);

            this.cache.set(path, group);
            resolve(group.clone());
          },
          undefined,
          (error) => reject(error)
        );
      });
    }
  }

  // House Builder Class
  class HouseBuilder {
    constructor(config, svgLoader) {
      this.config = config;
      this.svgLoader = svgLoader;
      this.components = {
        walls: [],
        windows: [],
        doors: [],
        roof: null
      };
    }

    async build(houseGroup) {
      await this.buildWalls(houseGroup);
      await this.buildWindows(houseGroup);
      await this.buildDoors(houseGroup);
      this.buildRoof(houseGroup);
    }

    async buildWalls(houseGroup) {
      const { wallHeight, storyHeight, wallLength, wallDepth, stories } = this.config;
      
      try {
        const wallSVG = await this.svgLoader.loadSVG(this.config.components.wallPath);
        
        // Get SVG bounding box to calculate proper scale
        const box = new THREE.Box3().setFromObject(wallSVG);
        const size = box.getSize(new THREE.Vector3());
        
        // Scale to fit wall dimensions (much smaller scale)
        const scaleX = wallLength / size.x;
        const scaleY = wallHeight / size.y;
        const scaleZ = 0.01; // Very thin for walls

        for (let story = 0; story < stories; story++) {
          const yOffset = story * storyHeight;

          // Front wall
          const frontWall = wallSVG.clone();
          frontWall.scale.set(scaleX, scaleY, scaleZ);
          frontWall.position.set(0, yOffset + wallHeight / 2, wallDepth / 2);
          houseGroup.add(frontWall);
          this.components.walls.push(frontWall);

          // Back wall
          const backWall = wallSVG.clone();
          backWall.scale.set(scaleX, scaleY, scaleZ);
          backWall.position.set(0, yOffset + wallHeight / 2, -wallDepth / 2);
          backWall.rotation.y = Math.PI;
          houseGroup.add(backWall);
          this.components.walls.push(backWall);

          // Left wall
          const leftWall = wallSVG.clone();
          leftWall.scale.set(wallDepth / size.x, scaleY, scaleZ);
          leftWall.position.set(-wallLength / 2, yOffset + wallHeight / 2, 0);
          leftWall.rotation.y = Math.PI / 2;
          houseGroup.add(leftWall);
          this.components.walls.push(leftWall);

          // Right wall
          const rightWall = wallSVG.clone();
          rightWall.scale.set(wallDepth / size.x, scaleY, scaleZ);
          rightWall.position.set(wallLength / 2, yOffset + wallHeight / 2, 0);
          rightWall.rotation.y = -Math.PI / 2;
          houseGroup.add(rightWall);
          this.components.walls.push(rightWall);
        }
      } catch (err) {
        console.error('Error loading walls:', err);
        throw new Error('Failed to load wall components');
      }
    }

    async buildWindows(houseGroup) {
      const { wallHeight, storyHeight, wallLength, wallDepth, stories } = this.config;
      
      try {
        const windowSVG = await this.svgLoader.loadSVG(this.config.components.windowPath);
        
        // Get window SVG size
        const box = new THREE.Box3().setFromObject(windowSVG);
        const size = box.getSize(new THREE.Vector3());
        
        // Make windows reasonably sized (3 feet wide, 4 feet tall)
        const windowWidth = 3;
        const windowHeight = 4;
        const scaleX = windowWidth / size.x;
        const scaleY = windowHeight / size.y;
        const scaleZ = 0.02;
        
        const windowSpacing = wallLength / 4; // Space windows evenly

        for (let story = 0; story < stories; story++) {
          const yOffset = story * storyHeight + wallHeight / 2;

          // Front wall windows (3 windows per floor)
          for (let i = -1; i <= 1; i++) {
            const window = windowSVG.clone();
            window.scale.set(scaleX, scaleY, scaleZ);
            window.position.set(i * windowSpacing, yOffset, wallDepth / 2 + 0.1);
            houseGroup.add(window);
            this.components.windows.push(window);
          }

          // Side walls (1 window each)
          const rightWindow = windowSVG.clone();
          rightWindow.scale.set(scaleX, scaleY, scaleZ);
          rightWindow.position.set(wallLength / 2 + 0.1, yOffset, 0);
          rightWindow.rotation.y = -Math.PI / 2;
          houseGroup.add(rightWindow);

          const leftWindow = windowSVG.clone();
          leftWindow.scale.set(scaleX, scaleY, scaleZ);
          leftWindow.position.set(-wallLength / 2 - 0.1, yOffset, 0);
          leftWindow.rotation.y = Math.PI / 2;
          houseGroup.add(leftWindow);
        }
      } catch (err) {
        console.warn('Windows not available, using fallback');
      }
    }

    async buildDoors(houseGroup) {
      const { wallHeight } = this.config;
      
      try {
        const doorSVG = await this.svgLoader.loadSVG(this.config.components.doorPath);
        const scale = 0.2;

        const frontDoor = doorSVG.clone();
        frontDoor.scale.set(scale, scale, scale);
        frontDoor.position.set(-10, wallHeight / 3, this.config.wallDepth / 2 + 0.3);
        houseGroup.add(frontDoor);
        this.components.doors.push(frontDoor);
      } catch (err) {
        console.warn('Door not available, using fallback');
      }
    }

    buildRoof(houseGroup) {
      const { wallLength, wallDepth, storyHeight, stories } = this.config;
      const yOffset = stories * storyHeight + 10;

      // Modern flat roof
      const roofGeometry = new THREE.BoxGeometry(
        wallLength + 4,
        1,
        wallDepth + 4
      );

      const roofMaterial = new THREE.MeshStandardMaterial({
        color: 0x2d2d2d,
        roughness: 0.9,
        metalness: 0.1
      });

      const roof = new THREE.Mesh(roofGeometry, roofMaterial);
      roof.position.set(0, yOffset, 0);
      roof.castShadow = true;
      houseGroup.add(roof);
      this.components.roof = roof;
    }
  }

  // Initialize Three.js scene
  useEffect(() => {
    if (!containerRef.current) return;

    // Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe8f4f8);
    sceneRef.current = scene;

    // Isometric camera
    const aspect = containerRef.current.clientWidth / containerRef.current.clientHeight;
    const frustumSize = 50;
    const camera = new THREE.OrthographicCamera(
      frustumSize * aspect / -2,
      frustumSize * aspect / 2,
      frustumSize / 2,
      frustumSize / -2,
      0.1,
      1000
    );
    camera.position.set(30, 30, 30);
    camera.lookAt(0, 10, 0);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ 
      antialias: true,
      alpha: true 
    });
    renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(20, 40, 20);
    directionalLight.castShadow = true;
    directionalLight.shadow.camera.left = -50;
    directionalLight.shadow.camera.right = 50;
    directionalLight.shadow.camera.top = 50;
    directionalLight.shadow.camera.bottom = -50;
    scene.add(directionalLight);

    // Ground
    const groundGeometry = new THREE.PlaneGeometry(100, 100);
    const groundMaterial = new THREE.MeshStandardMaterial({ 
      color: 0xc8e6c9,
      roughness: 0.8
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // House group
    const houseGroup = new THREE.Group();
    scene.add(houseGroup);
    houseGroupRef.current = houseGroup;

    // Build house
    const svgLoader = new SVGComponentLoader();
    const builder = new HouseBuilder(houseConfig, svgLoader);
    
    builder.build(houseGroup)
      .then(() => {
        setLoading(false);
        onLoad();
      })
      .catch((err) => {
        console.error('Error building house:', err);
        setError(err.message);
        setLoading(false);
        onError(err);
      });

    // Animation loop
    const animate = () => {
      animationFrameRef.current = requestAnimationFrame(animate);

      // Apply momentum when not dragging
      const rotState = rotationStateRef.current;
      if (!isDragging && Math.abs(rotState.velocity) > 0.001) {
        rotState.velocity *= 0.95; // Friction
        rotState.current += rotState.velocity;
        if (houseGroupRef.current) {
          houseGroupRef.current.rotation.y = rotState.current;
        }
      }

      renderer.render(scene, camera);
    };
    animate();

    // Window resize
    const handleResize = () => {
      if (!containerRef.current || !cameraRef.current || !rendererRef.current) return;
      
      const aspect = containerRef.current.clientWidth / containerRef.current.clientHeight;
      cameraRef.current.left = frustumSize * aspect / -2;
      cameraRef.current.right = frustumSize * aspect / 2;
      cameraRef.current.top = frustumSize / 2;
      cameraRef.current.bottom = frustumSize / -2;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(
        containerRef.current.clientWidth,
        containerRef.current.clientHeight
      );
    };
    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (rendererRef.current && containerRef.current) {
        containerRef.current.removeChild(rendererRef.current.domElement);
      }
    };
  }, []);

  // Mouse/touch handlers for rotation
  const handlePointerDown = (e) => {
    setIsDragging(true);
    const clientX = e.clientX || e.touches?.[0]?.clientX || 0;
    const clientY = e.clientY || e.touches?.[0]?.clientY || 0;
    rotationStateRef.current.previousMouse = { x: clientX, y: clientY };
    rotationStateRef.current.velocity = 0;
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    
    const clientX = e.clientX || e.touches?.[0]?.clientX || 0;
    const deltaX = clientX - rotationStateRef.current.previousMouse.x;
    rotationStateRef.current.velocity = deltaX * 0.01;
    rotationStateRef.current.current += rotationStateRef.current.velocity;
    
    if (houseGroupRef.current) {
      houseGroupRef.current.rotation.y = rotationStateRef.current.current;
    }
    
    rotationStateRef.current.previousMouse.x = clientX;
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      {loading && (
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          background: 'rgba(0, 0, 0, 0.7)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontSize: '18px',
          zIndex: 100
        }}>
          Loading house components...
        </div>
      )}
      
      {error && (
        <div style={{
          position: 'absolute',
          top: '20px',
          left: '50%',
          transform: 'translateX(-50%)',
          background: '#f44336',
          color: 'white',
          padding: '12px 20px',
          borderRadius: '8px',
          zIndex: 100
        }}>
          Error: {error}
        </div>
      )}
      
      <div
        ref={containerRef}
        onMouseDown={handlePointerDown}
        onMouseMove={handlePointerMove}
        onMouseUp={handlePointerUp}
        onMouseLeave={handlePointerUp}
        onTouchStart={handlePointerDown}
        onTouchMove={handlePointerMove}
        onTouchEnd={handlePointerUp}
        style={{
          width: '100%',
          height: '100%',
          cursor: isDragging ? 'grabbing' : 'grab',
          touchAction: 'none'
        }}
      />
    </div>
  );
};

export default IsometricHouseViewer;
